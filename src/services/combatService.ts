import { v4 as uuidv4 } from 'uuid';
import { CombatSession, InitiativeEntry } from '../types/Combat';
import * as gapiUtils from '../logic/utils';

const WORDSMITH_FOLDER_NAME = 'WordSmith';
const GAMEMASTER_FOLDER_NAME = 'GameMaster';
const COMBAT_FOLDER_NAME = 'combat';
const COMBAT_FILE_NAME = 'current-combat';

// Cache for folder IDs to prevent duplicate folder creation
let cachedCombatFolderId: string | null = null;
let folderCreationPromise: Promise<string> | null = null;

// Get the combat folder path
const getCombatFolderId = async (): Promise<string> => {
  try {
    // Return cached folder ID if available
    if (cachedCombatFolderId) {
      console.log('📁 Using cached combat folder ID:', cachedCombatFolderId);
      return cachedCombatFolderId;
    }

    console.log('📁 Creating/finding combat folder structure...');
    
    // If folder creation is already in progress, wait for it
    if (folderCreationPromise) {
      console.log('⏳ Waiting for ongoing folder creation...');
      return await folderCreationPromise;
    }

    // Start folder creation and cache the promise
    folderCreationPromise = (async () => {
      console.log('📂 Getting root folder...');
      const rootFolderId = await gapiUtils.ensureMainFolderExists(WORDSMITH_FOLDER_NAME);
      console.log('📂 Root folder ID:', rootFolderId);
      
      console.log('📂 Getting GameMaster folder...');
      const gameMasterFolderId = await gapiUtils.ensureFolderExists(GAMEMASTER_FOLDER_NAME, rootFolderId);
      console.log('📂 GameMaster folder ID:', gameMasterFolderId);
      
      console.log('📂 Getting combat folder...');
      const combatFolderId = await gapiUtils.ensureFolderExists(COMBAT_FOLDER_NAME, gameMasterFolderId);
      console.log('📂 Combat folder ID:', combatFolderId);
      
      // Cache the folder ID
      cachedCombatFolderId = combatFolderId;
      folderCreationPromise = null; // Clear the promise
      console.log('✅ Combat folder structure ready, cached ID:', combatFolderId);
      return combatFolderId;
    })();

    return await folderCreationPromise;
  } catch (error) {
    folderCreationPromise = null; // Clear on error
    console.error('❌ Failed to ensure combat folder exists:', error);
    throw error;
  }
};

// Find combat file in folder
const findCombatFile = async (folderId: string): Promise<any[]> => {
  try {
    const response = await window.gapi.client.drive.files.list({
      q: `(name='${COMBAT_FILE_NAME}.txt' or name='${COMBAT_FILE_NAME}.json') and '${folderId}' in parents and trashed=false`,
      fields: "files(id, name)"
    });
    return response.result.files || [];
  } catch (error) {
    console.error('Error finding combat file:', error);
    return [];
  }
};

// Save combat session to Google Drive
export const saveCombatSession = async (session: CombatSession): Promise<void> => {
  try {
    console.log('💾 [saveCombatSession] Starting save operation...', {
      sessionId: session.id,
      isActive: session.isActive,
      participantCount: session.participants.length,
      round: session.round,
      currentParticipantId: session.currentParticipantId
    });

    // Check if session is inactive/ended - avoid saving ended sessions
    if (session.isActive === false) {
      console.log('⏸️ [saveCombatSession] Session is inactive, skipping save');
      return;
    }

    console.log('📁 [saveCombatSession] Getting combat folder ID...');
    const combatFolderId = await getCombatFolderId();
    console.log('📁 [saveCombatSession] Combat folder ID:', combatFolderId);
    
    const sessionData = JSON.stringify(session, null, 2);
    console.log('📄 [saveCombatSession] Session data length:', sessionData.length);
    
    console.log('🔍 [saveCombatSession] Looking for existing combat files...');
    // Find and delete any existing combat files to avoid duplicates
    const existingFiles = await findCombatFile(combatFolderId);
    console.log('📋 [saveCombatSession] Found existing files:', existingFiles.length);
    
    if (existingFiles.length > 0) {
      // Update the first file and delete any extras
      const fileId = existingFiles[0].id;
      console.log('✏️ [saveCombatSession] Updating existing file:', fileId);
      await gapiUtils.updateFileInFolder(fileId, COMBAT_FILE_NAME, sessionData, combatFolderId);
      console.log('✅ [saveCombatSession] File updated successfully');
      
      // Delete any duplicate files
      if (existingFiles.length > 1) {
        console.log('🧹 [saveCombatSession] Cleaning up duplicate files...');
        for (let i = 1; i < existingFiles.length; i++) {
          try {
            await gapiUtils.deleteFile(existingFiles[i].id);
            console.log(`🗑️ [saveCombatSession] Deleted duplicate combat file: ${existingFiles[i].name}`);
          } catch (error) {
            console.error('❌ [saveCombatSession] Failed to delete duplicate file:', error);
          }
        }
      }
      
      console.log('✅ [saveCombatSession] Combat session updated successfully');
    } else {
      // Create new file only if none exists
      console.log('📝 [saveCombatSession] Creating new combat file...');
      await gapiUtils.createFileInFolder(combatFolderId, COMBAT_FILE_NAME, sessionData);
      console.log('✅ [saveCombatSession] Combat session saved successfully');
    }
  } catch (error) {
    console.error('❌ [saveCombatSession] Failed to save combat session:', error);
    throw error;
  }
};

// Load combat session from Google Drive
export const loadCombatSession = async (): Promise<CombatSession | null> => {
  try {
    const combatFolderId = await getCombatFolderId();
    const files = await findCombatFile(combatFolderId);
    
    if (files.length === 0) {
      console.log('No combat session found');
      return null;
    }
    
    const fileId = files[0].id;
    const fileContent = await gapiUtils.readFileContent(fileId);
    
    if (!fileContent) {
      console.log('Combat session file is empty');
      return null;
    }
    
    const session = JSON.parse(fileContent) as CombatSession;
    
    // Ensure backward compatibility - migrate old format
    if ('currentTurnIndex' in session && !session.currentParticipantId) {
      // Old format: try to derive current participant from index
      const oldIndex = (session as any).currentTurnIndex || 0;
      const activeParticipants = session.participants.filter(p => !p.isDown);
      if (activeParticipants.length > 0 && oldIndex < activeParticipants.length) {
        session.currentParticipantId = activeParticipants[oldIndex].id;
      } else {
        session.currentParticipantId = activeParticipants[0]?.id || null;
      }
    }
    
    console.log('Combat session loaded successfully');
    return session;
  } catch (error) {
    console.error('Failed to load combat session:', error);
    return null;
  }
};

// Create a new combat session
export const createCombatSession = (): CombatSession => {
  const currentDate = new Date().toISOString();
  return {
    id: uuidv4(),
    round: 1,
    currentParticipantId: null,
    participants: [],
    isActive: true,
    createdAt: currentDate,
    updatedAt: currentDate
  };
};

// Delete combat session from Google Drive
export const deleteCombatSession = async (): Promise<void> => {
  try {
    console.log('🗑️ [deleteCombatSession] Starting delete operation...');
    
    console.log('📁 [deleteCombatSession] Getting combat folder ID...');
    const combatFolderId = await getCombatFolderId();
    console.log('📁 [deleteCombatSession] Combat folder ID:', combatFolderId);
    
    console.log('🔍 [deleteCombatSession] Looking for combat files to delete...');
    const files = await findCombatFile(combatFolderId);
    console.log('📋 [deleteCombatSession] Found files to delete:', files.length);
    
    if (files.length === 0) {
      console.log('ℹ️ [deleteCombatSession] No combat session files found to delete');
      return;
    }
    
    // Delete all combat files to ensure cleanup
    for (const file of files) {
      try {
        console.log(`🗑️ [deleteCombatSession] Deleting file: ${file.name} (${file.id})`);
        await gapiUtils.deleteFile(file.id);
        console.log(`✅ [deleteCombatSession] Combat session file deleted: ${file.name}`);
      } catch (error) {
        console.error(`❌ [deleteCombatSession] Failed to delete combat file ${file.name}:`, error);
        // Continue trying to delete other files even if one fails
      }
    }
    
    console.log('✅ [deleteCombatSession] Combat session cleanup completed');
  } catch (error) {
    console.error('❌ [deleteCombatSession] Failed to delete combat session:', error);
    throw error;
  }
};

// Add participant to combat session
export const addParticipantToCombat = async (session: CombatSession, participant: InitiativeEntry): Promise<CombatSession> => {
  const updatedSession = {
    ...session,
    participants: [...session.participants, participant],
    updatedAt: new Date().toISOString()
  };
  
  await saveCombatSession(updatedSession);
  return updatedSession;
};

// Update participant in combat session
export const updateParticipantInCombat = async (session: CombatSession, updatedParticipant: InitiativeEntry): Promise<CombatSession> => {
  const updatedSession = {
    ...session,
    participants: session.participants.map(p => 
      p.id === updatedParticipant.id ? updatedParticipant : p
    ),
    updatedAt: new Date().toISOString()
  };
  
  await saveCombatSession(updatedSession);
  return updatedSession;
};

// Remove participant from combat session
export const removeParticipantFromCombat = async (session: CombatSession, participantId: string): Promise<CombatSession> => {
  const updatedSession = {
    ...session,
    participants: session.participants.filter(p => p.id !== participantId),
    updatedAt: new Date().toISOString()
  };
  
  await saveCombatSession(updatedSession);
  return updatedSession;
};

// End combat session
export const endCombatSession = async (session: CombatSession): Promise<void> => {
  const endedSession = {
    ...session,
    isActive: false,
    updatedAt: new Date().toISOString()
  };
  
  await saveCombatSession(endedSession);
  // Optionally delete the session file since combat is ended
  await deleteCombatSession();
};

// Clear cached folder ID (useful when starting fresh)
export const clearCache = (): void => {
  cachedCombatFolderId = null;
  folderCreationPromise = null;
};
