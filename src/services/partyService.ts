import { v4 as uuidv4 } from 'uuid';
import { Party, PartyMember, Quest, PartyLoot } from '../types/Party';
import { Character } from '../types/Character';
import * as gapiUtils from '../logic/utils/gapiUtils';
import * as characterService from './characterService';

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
    
    console.log(`Created party folder with ID: ${partyNameFolderId} in ${PARTY_FOLDER_NAME} folder`);
    
    // Make the party folder publicly accessible with edit permissions
    await makePartyFolderAccessible(partyNameFolderId);
    
    // Create a new party with settings
    const currentDate = new Date().toISOString();
    const newParty: Party = {
      id: partyNameFolderId,
      name: name,
      description: description,
      createdBy: creatorEmail, // Store creator's email in plaintext
      createdAt: currentDate,
      updatedAt: currentDate,
      members: [{
        id: character.id || '',
        name: character.name,
        joinedAt: currentDate
      }],
      quests: [],
      loot: [],
      notes: ''
    };
    
    // Save the party data to the new folder
    try {
      await savePartyData(partyNameFolderId, newParty);
      console.log('Successfully saved initial party data');
    } catch (error) {
      console.error('Error saving initial party data:', error);
      // Make a second attempt with more detailed logging
      try {
        const contentJson = JSON.stringify(newParty, null, 2);
        const result = await gapiUtils.createFileInFolder('content.json', contentJson, partyNameFolderId);
        console.log('Second attempt to save party data succeeded with file ID:', result);
        
        // Also make the content file accessible
        await makePartyFolderAccessible(result);
      } catch (secondError) {
        console.error('Second attempt to save party data failed:', secondError);
        throw new Error('Failed to create party content file');
      }
    }
    
    return newParty;
  } catch (error) {
    console.error('Error creating party:', error);
    throw error;
  }
};

// Join an existing party
export const joinParty = async (
  partyFolderId: string,
  character: Character,
  userEmail: string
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
        joinedAt: new Date().toISOString(),
      });

      // Update the party data
      party.updatedAt = new Date().toISOString();
      await savePartyData(partyFolderId, party);
    }

    return party;
  } catch (error) {
    console.error('Error joining party:', error);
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
      console.error('Invalid party folder ID:', partyFolderId);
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
    console.error('Error leaving party:', error);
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
      console.warn(`Content file not found in party folder ${partyFolderId}, files:`, files);
      
      // Retry with a more specific query for the content file
      try {
        const contentFiles = await window.gapi.client.drive.files.list({
          q: `name='content.json' and '${partyFolderId}' in parents and trashed=false`,
          fields: "*"
        });
        
        if (contentFiles?.result?.files?.length > 0) {
          const foundContentFile = contentFiles.result.files[0];
          console.log('Found content file with specific query:', foundContentFile);
          
          // Read content from file
          const fileContent = await gapiUtils.readFileContent(foundContentFile.id);
          return JSON.parse(fileContent);
        }
      } catch (specificQueryError) {
        console.error('Error in specific content file query:', specificQueryError);
      }
      
      // Check if we have write access to this folder
      try {
        // If we can't find the file but have the folder ID, create a new default content file
        console.log('Creating new content file for party folder', partyFolderId);
        
        // Get folder info to use folder name as party name
        const folderInfo = await gapiUtils.getFolderInfo(partyFolderId);
        const partyName = folderInfo?.name || 'Unknown Party';
        
        const timestamp = new Date().toISOString();
        
        // Create default party data
        const newParty: Party = {
          id: partyFolderId,
          name: partyName,
          description: '',
          createdBy: '',
          createdAt: timestamp,
          updatedAt: timestamp,
          members: [],
          quests: [],
          loot: [],
          notes: '',
        };
        
        // Save the new party data
        await savePartyData(partyFolderId, newParty);
        
        return newParty;
      } catch (createError) {
        console.error('Error creating new content file:', createError);
        throw new Error('Party content file not found and could not be created');
      }
    }

    // Read content from file
    try {
      const fileContent = await gapiUtils.readFileContent(contentFile.id);
      const partyData = JSON.parse(fileContent);
      
      // Ensure the party has the required fields
      if (!partyData.members) partyData.members = [];
      if (!partyData.quests) partyData.quests = [];
      if (!partyData.loot) partyData.loot = [];
      if (!partyData.notes) partyData.notes = '';
      
      return partyData;
    } catch (readError) {
      console.error('Error reading party content file:', readError);
      throw new Error('Failed to read party content file');
    }
  } catch (error) {
    console.error('Error getting party data:', error);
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

    // Convert party to JSON string
    const contentJson = JSON.stringify(party, null, 2);

    // Ensure we save as content.json, not content.txt
    if (contentFile) {
      // Update existing file
      await gapiUtils.updateFileInFolder(contentFile.id, 'content.json', contentJson, partyFolderId);
      console.log('Updated existing party content file', contentFile.id);
    } else {
      // Create new file, explicitly using content.json
      try {
        const newFileId = await window.gapi.client.drive.files.create({
          resource: {
            name: 'content.json',
            mimeType: 'application/json',
            parents: [partyFolderId]
          },
          fields: 'id'
        }).then((response: { result: { id: string } }) => response.result.id);
        
        // Update the content of the newly created file
        await window.gapi.client.request({
          path: `/upload/drive/v3/files/${newFileId}`,
          method: 'PATCH',
          params: {
            uploadType: 'media'
          },
          headers: {
            'Content-Type': 'application/json'
          },
          body: contentJson
        });
        
        console.log('Created new party content file with correct extension', newFileId);
      } catch (createJsonError) {
        // Fallback to regular method if direct method fails
        console.warn('Error creating JSON file directly, trying fallback method:', createJsonError);
        const newFileId = await gapiUtils.createFileInFolder(partyFolderId, 'content.json', contentJson);
        console.log('Created new party content file with fallback method', newFileId);
      }
    }
  } catch (error) {
    console.error('Error saving party data:', error);
    throw error;
  }
};

// Add a quest to the party
export const addQuest = async (
  partyFolderId: string,
  title: string,
  description: string
): Promise<Party> => {
  try {
    const party = await getPartyData(partyFolderId);
    const timestamp = new Date().toISOString();

    const newQuest: Quest = {
      id: uuidv4(),
      title,
      description,
      status: 'active',
      notes: '',
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    party.quests.push(newQuest);
    party.updatedAt = timestamp;

    await savePartyData(partyFolderId, party);
    return party;
  } catch (error) {
    console.error('Error adding quest:', error);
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

    party.quests[questIndex] = {
      ...party.quests[questIndex],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    party.updatedAt = new Date().toISOString();
    await savePartyData(partyFolderId, party);
    return party;
  } catch (error) {
    console.error('Error updating quest:', error);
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
    console.error('Error adding loot:', error);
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
    console.error('Error updating party notes:', error);
    throw error;
  }
};

// Update party details
export const updateParty = async (
  partyFolderId: string,
  updates: { name?: string; description?: string }
): Promise<Party> => {
  try {
    const party = await getPartyData(partyFolderId);
    
    if (updates.name) {
      party.name = updates.name;
    }
    
    if (updates.description !== undefined) {
      party.description = updates.description;
    }
    
    party.updatedAt = new Date().toISOString();
    
    await savePartyData(partyFolderId, party);
    return party;
  } catch (error) {
    console.error('Error updating party details:', error);
    throw error;
  }
};

// Delete a party
export const deleteParty = async (partyFolderId: string): Promise<boolean> => {
  try {
    // Attempt to trash the folder (safer than permanent delete)
    await window.gapi.client.drive.files.update({
      fileId: partyFolderId,
      resource: {
        trashed: true
      }
    });
    
    console.log(`Party folder ${partyFolderId} moved to trash`);
    return true;
  } catch (error) {
    console.error('Error deleting party:', error);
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
    console.error('Error making party folder accessible:', error);
    throw error;
  }
}; 