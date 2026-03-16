import { v4 as uuidv4 } from 'uuid';
import { Party, Quest, PartyLoot } from '../types/Party';
import { Character } from '../types/Character';
import * as gapiUtils from '../logic/utils';
import {
  createFile,
  updateFile,
  trashFile,
} from './driveService';
import { migrateParty, CURRENT_PARTY_SCHEMA_VERSION } from '../logic/partyMigration';
import { questAwardsPoints } from '../logic/utils/partyRankUtils';
import logger from '../utils/logger';

const WORDSMITH_FOLDER_NAME = 'WordSmith';
const PARTY_FOLDER_NAME = 'party';

// Create a new party
export const createParty = async (name: string, description: string, character: Character, creatorEmail: string): Promise<Party> => {
  try {
    // Get the WordSmith folder ID
    const rootFolderId = await gapiUtils.ensureMainFolderExists(WORDSMITH_FOLDER_NAME);

    // Create or get the party subfolder
    const partyFolderId = await gapiUtils.ensureFolderExists(PARTY_FOLDER_NAME, rootFolderId);
    
    // Create a folder with the party name within the party subfolder
    const partyNameFolderId = await gapiUtils.ensureFolderExists(name, partyFolderId);
    
    logger.debug(`Created party folder with ID: ${partyNameFolderId} in ${PARTY_FOLDER_NAME} folder`);
    
    // Make the party folder publicly accessible with edit permissions
    await makePartyFolderAccessible(partyNameFolderId);
    
    // Create a new party with settings
    const currentDate = new Date().toISOString();
    const newParty: Party = {
      schemaVersion: CURRENT_PARTY_SCHEMA_VERSION,
      id: partyNameFolderId,
      name: name,
      description: description,
      rank: 'F', // Default rank
      credits: 0, // Initial credits
      createdBy: creatorEmail, // Store creator's email in plaintext
      createdAt: currentDate,
      updatedAt: currentDate,
      members: [{
        id: character.id || '',
        name: character.name,
        species: character.species || undefined,
        level: character.level ?? undefined,
        joinedAt: currentDate
      }],
      quests: [],
      loot: [],
      notes: '',
      questsCompleted: 0,
      rankProgress: 0,
    };
    
    // Save the party data to the folder
    await savePartyData(partyNameFolderId, newParty);
    
    logger.debug('Party created successfully:', newParty);
    return newParty;
  } catch (error) {
    logger.error('Error creating party:', error);
    throw error;
  }
};

// Join an existing party
export const joinParty = async (
  partyFolderId: string,
  character: Character
): Promise<Party> => {
  try {
    // Verify the party folder exists
    const folder = await gapiUtils.getFolderInfo(partyFolderId);
    if (!folder) {
      throw new Error('Party folder not found. Check the party ID and try again.');
    }

    // Get party data
    const party = await getPartyData(partyFolderId);

    // Check if character is already a member
    const isAlreadyMember = party.members.some(member => member.id === character.id);
    if (!isAlreadyMember) {
      // Add character to party members (without storing email)
      party.members.push({
        id: character.id || '',
        name: character.name,
        species: character.species || undefined,
        level: character.level ?? undefined,
        joinedAt: new Date().toISOString(),
      });

      // Update the party data
      party.updatedAt = new Date().toISOString();
      await savePartyData(partyFolderId, party);
    }

    return party;
  } catch (error) {
    logger.error('Error joining party:', error);
    throw error;
  }
};

// Leave a party
export const leaveParty = async (
  partyFolderId: string,
  character: Character
): Promise<boolean> => {
  try {
    if (!partyFolderId || partyFolderId === 'undefined') {
      logger.error('Invalid party folder ID:', partyFolderId);
      throw new Error('Invalid party ID. Cannot leave party.');
    }

    // Get party data
    const party = await getPartyData(partyFolderId);

    // Remove character from party members
    const memberIndex = party.members.findIndex(member => member.id === character.id);
    if (memberIndex !== -1) {
      party.members.splice(memberIndex, 1);
      party.updatedAt = new Date().toISOString();
      await savePartyData(partyFolderId, party);
      return true;
    }

    return false;
  } catch (error) {
    logger.error('Error leaving party:', error);
    throw error;
  }
};

// Get party data
export const getPartyData = async (partyFolderId: string): Promise<Party> => {
  try {
    // Get files in the party folder
    const files = await gapiUtils.fetchFilesFromFolder(partyFolderId);
    const contentFile = files.find(file => file.name === 'content.json' || file.name === 'content');
    
    if (!contentFile) {
      logger.warn(`Content file not found in party folder ${partyFolderId}, files:`, files);
      
      // Retry with a more specific query for the content file
      try {
        const contentFiles = await gapiUtils.fetchFilesFromFolder(
          partyFolderId,
          "name='content.json' and trashed=false",
        );
        
        if (contentFiles.length > 0) {
          const foundContentFile = contentFiles[0];
          logger.debug('Found content file with specific query:', foundContentFile);
          
          // Read content from file
          const fileContent = await gapiUtils.readFileContent(foundContentFile.id);
          return migrateParty(JSON.parse(fileContent));
        }
      } catch (specificQueryError) {
        logger.error('Error in specific content file query:', specificQueryError);
      }
      
      // Check if we have write access to this folder
      try {
        // If we can't find the file but have the folder ID, create a new default content file
        logger.debug('Creating new content file for party folder', partyFolderId);
        
        // Get folder info to use folder name as party name
        const folderInfo = await gapiUtils.getFolderInfo(partyFolderId);
        const partyName = folderInfo?.name || 'Unknown Party';
        
        const timestamp = new Date().toISOString();
        
        // Create default party data
        const newParty: Party = {
          schemaVersion: CURRENT_PARTY_SCHEMA_VERSION,
          id: partyFolderId,
          name: partyName,
          description: '',
          rank: 'F', // Default rank
          credits: 0, // Initial credits
          createdBy: '',
          createdAt: timestamp,
          updatedAt: timestamp,
          members: [],
          quests: [],
          loot: [],
          notes: '',
          questsCompleted: 0,
          rankProgress: 0,
        };
        
        // Save the new party data
        await savePartyData(partyFolderId, newParty);
        
        return newParty;
      } catch (createError) {
        logger.error('Error creating new content file:', createError);
        throw new Error('Party content file not found and could not be created');
      }
    }

    // Read content from file
    try {
      const fileContent = await gapiUtils.readFileContent(contentFile.id);
      const partyData = migrateParty(JSON.parse(fileContent));
      
      // Ensure the party has the required fields
      if (!partyData.members) partyData.members = [];
      if (!partyData.quests) partyData.quests = [];
      if (!partyData.loot) partyData.loot = [];
      if (!partyData.notes) partyData.notes = '';
      
      return partyData;
    } catch (readError) {
      logger.error('Error reading party content file:', readError);
      throw new Error('Failed to read party content file');
    }
  } catch (error) {
    logger.error('Error getting party data:', error);
    throw error;
  }
};

// Save party data
export const savePartyData = async (partyFolderId: string, party: Party): Promise<void> => {
  try {
    // Check if content.json already exists
    const files = await gapiUtils.fetchFilesFromFolder(partyFolderId);
    let contentFile = files.find(file => file.name === 'content.json');
    
    // Also check for 'content' without extension
    if (!contentFile) {
      contentFile = files.find(file => file.name === 'content');
    }

    // Stamp current schema version before saving
    party.schemaVersion = CURRENT_PARTY_SCHEMA_VERSION;

    // Convert party to JSON string
    const contentJson = JSON.stringify(party, null, 2);

    if (contentFile) {
      // Update existing file
      await updateFile(contentFile.id, contentJson, 'application/json');
      logger.debug('Updated existing party content file', contentFile.id);
    } else {
      // Create new file using DriveService
      const newFileId = await createFile('content.json', contentJson, partyFolderId, 'application/json');
      logger.debug('Created new party content file', newFileId);
    }
  } catch (error) {
    logger.error('Error saving party data:', error);
    throw error;
  }
};

// Add a quest to the party
export const addQuest = async (
  partyFolderId: string,
  title: string,
  description: string,
  rank: 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S' = 'F',
  reward: string = '',
  points: number = 1
): Promise<Party> => {
  try {
    const party = await getPartyData(partyFolderId);
    const timestamp = new Date().toISOString();

    const newQuest: Quest = {
      id: uuidv4(),
      title,
      description,
      status: 'active',
      rank,
      reward,
      notes: '',
      points,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    party.quests.push(newQuest);
    party.updatedAt = timestamp;

    await savePartyData(partyFolderId, party);
    return party;
  } catch (error) {
    logger.error('Error adding quest:', error);
    throw error;
  }
};

// Update a quest
export const updateQuest = async (
  partyFolderId: string,
  questId: string,
  updates: Partial<Quest>
): Promise<Party> => {
  try {
    const party = await getPartyData(partyFolderId);
    const questIndex = party.quests.findIndex(quest => quest.id === questId);

    if (questIndex === -1) {
      throw new Error('Quest not found');
    }

    // Track questsCompleted when status transitions to/from 'completed',
    // or when points change on an already-completed quest.
    // Only quests at the party's rank or one tier above award points.
    const quest = party.quests[questIndex];
    const questRank = updates.rank ?? quest.rank;
    const oldPoints = quest.points ?? 1;
    const newPoints = updates.points ?? oldPoints;
    const oldStatus = quest.status;
    const newStatus = updates.status;
    const eligible = questAwardsPoints(party.rank, questRank);
    if (newStatus && newStatus !== oldStatus) {
      if (newStatus === 'completed' && eligible) {
        party.questsCompleted = (party.questsCompleted ?? 0) + newPoints;
      } else if (oldStatus === 'completed' && questAwardsPoints(party.rank, quest.rank)) {
        party.questsCompleted = Math.max(0, (party.questsCompleted ?? 0) - oldPoints);
      }
    } else if (oldStatus === 'completed' && questAwardsPoints(party.rank, quest.rank)) {
      // Handle points change or rank change on a completed quest
      if (updates.points != null && updates.points !== oldPoints) {
        party.questsCompleted = Math.max(0, (party.questsCompleted ?? 0) - oldPoints + (eligible ? newPoints : 0));
      }
      if (updates.rank != null && updates.rank !== quest.rank) {
        // Quest rank changed: remove old contribution, add new if still eligible
        party.questsCompleted = Math.max(0, (party.questsCompleted ?? 0) - oldPoints + (eligible ? newPoints : 0));
      }
    }

    party.quests[questIndex] = {
      ...party.quests[questIndex],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    party.updatedAt = new Date().toISOString();
    await savePartyData(partyFolderId, party);
    return party;
  } catch (error) {
    logger.error('Error updating quest:', error);
    throw error;
  }
};

// Add loot to the party
export const addLoot = async (
  partyFolderId: string,
  name: string,
  description: string,
  quantity: number
): Promise<Party> => {
  try {
    const party = await getPartyData(partyFolderId);
    const timestamp = new Date().toISOString();

    const newLoot: PartyLoot = {
      id: uuidv4(),
      name,
      description,
      quantity,
      createdAt: timestamp,
    };

    party.loot.push(newLoot);
    party.updatedAt = timestamp;

    await savePartyData(partyFolderId, party);
    return party;
  } catch (error) {
    logger.error('Error adding loot:', error);
    throw error;
  }
};

// Update party notes
export const updatePartyNotes = async (
  partyFolderId: string,
  notes: string
): Promise<Party> => {
  try {
    const party = await getPartyData(partyFolderId);
    
    party.notes = notes;
    party.updatedAt = new Date().toISOString();

    await savePartyData(partyFolderId, party);
    return party;
  } catch (error) {
    logger.error('Error updating party notes:', error);
    throw error;
  }
};

// Delete a quest from the party
export const deleteQuest = async (
  partyFolderId: string,
  questId: string,
): Promise<Party> => {
  try {
    const party = await getPartyData(partyFolderId);
    const questIndex = party.quests.findIndex(quest => quest.id === questId);

    if (questIndex === -1) {
      throw new Error('Quest not found');
    }

    // If the quest was completed and eligible, decrement by its point value
    if (party.quests[questIndex].status === 'completed' && questAwardsPoints(party.rank, party.quests[questIndex].rank)) {
      const questPoints = party.quests[questIndex].points ?? 1;
      party.questsCompleted = Math.max(0, (party.questsCompleted ?? 0) - questPoints);
    }

    party.quests.splice(questIndex, 1);
    party.updatedAt = new Date().toISOString();

    await savePartyData(partyFolderId, party);
    return party;
  } catch (error) {
    logger.error('Error deleting quest:', error);
    throw error;
  }
};

// Update party details
export const updateParty = async (
  partyFolderId: string,
  updates: { name?: string; description?: string; rank?: 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S' }
): Promise<Party> => {
  try {
    const party = await getPartyData(partyFolderId);
    
    if (updates.name) {
      party.name = updates.name;
    }
    
    if (updates.description !== undefined) {
      party.description = updates.description;
    }
    
    if (updates.rank) {
      party.rank = updates.rank;
      // Points are spent on the rank change — reset counters
      party.questsCompleted = 0;
      party.rankProgress = 0;
    }
    
    party.updatedAt = new Date().toISOString();
    
    await savePartyData(partyFolderId, party);
    return party;
  } catch (error) {
    logger.error('Error updating party details:', error);
    throw error;
  }
};

// Delete a party
export const deleteParty = async (partyFolderId: string): Promise<boolean> => {
  try {
    await trashFile(partyFolderId);
    logger.debug(`Party folder ${partyFolderId} moved to trash`);
    return true;
  } catch (error) {
    logger.error('Error deleting party:', error);
    throw new Error('Failed to delete party. Please try again.');
  }
};

// Make party folder accessible to others
export const makePartyFolderAccessible = async (partyFolderId: string): Promise<void> => {
  try {
    // Set permissions to allow anyone with the link to edit
    await window.gapi.client.drive.permissions.create({
      fileId: partyFolderId,
      resource: {
        role: 'writer',
        type: 'anyone',
        allowFileDiscovery: false,
      },
    });

    // Do the same for any content.json file
    const files = await gapiUtils.fetchFilesFromFolder(partyFolderId);
    const contentFile = files.find(file => file.name === 'content.json');

    if (contentFile) {
      await window.gapi.client.drive.permissions.create({
        fileId: contentFile.id,
        resource: {
          role: 'writer',
          type: 'anyone',
          allowFileDiscovery: false,
        },
      });
    }
  } catch (error) {
    logger.error('Error making party folder accessible:', error);
    throw error;
  }
};

// Add updatePartyCredits function
export const updatePartyCredits = async (
  partyFolderId: string,
  credits: number
): Promise<Party> => {
  try {
    const party = await getPartyData(partyFolderId);
    
    party.credits = credits;
    party.updatedAt = new Date().toISOString();
    
    await savePartyData(partyFolderId, party);
    return party;
  } catch (error) {
    logger.error('Error updating party credits:', error);
    throw error;
  }
}; 