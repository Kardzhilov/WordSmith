import { v4 as uuidv4 } from 'uuid';
import { CombatSession, InitiativeEntry } from '../types/Combat';
import * as gapiUtils from '../logic/utils';
import { findOrCreateFolder, listFiles } from './driveService';
import { apiRequest } from './apiClient';
import logger from '../utils/logger';

const WORDSMITH_FOLDER_NAME = 'WordSmith';
const GAMEMASTER_FOLDER_NAME = 'GameMaster';
const COMBAT_FOLDER_NAME = 'combat';
const COMBAT_FILE_NAME = 'current-combat';

// Cache for folder IDs to prevent duplicate folder creation
let cachedCombatFolderId: string | null = null;
let folderCreationPromise: Promise<string> | null = null;

/**
 * Resolve the combat folder path: WordSmith → GameMaster → combat.
 * Uses module-level + DriveService caching to avoid redundant API calls.
 */
const getCombatFolderId = async (): Promise<string> => {
  if (cachedCombatFolderId) return cachedCombatFolderId;
  if (folderCreationPromise) return folderCreationPromise;

  folderCreationPromise = (async () => {
    try {
      const rootFolderId = await gapiUtils.ensureMainFolderExists(WORDSMITH_FOLDER_NAME);
      const gameMasterFolderId = await findOrCreateFolder({
        name: GAMEMASTER_FOLDER_NAME,
        parentId: rootFolderId,
        cacheKey: 'wordsmith_gamemaster_folder_id',
      });
      const combatFolderId = await findOrCreateFolder({
        name: COMBAT_FOLDER_NAME,
        parentId: gameMasterFolderId,
      });
      cachedCombatFolderId = combatFolderId;
      return combatFolderId;
    } finally {
      folderCreationPromise = null;
    }
  })();

  return folderCreationPromise;
};

/**
 * Find combat file(s) inside the combat folder.
 */
const findCombatFile = async (folderId: string): Promise<Array<{ id: string; name: string }>> => {
  try {
    return await listFiles(
      folderId,
      `(name = '${COMBAT_FILE_NAME}.txt' or name = '${COMBAT_FILE_NAME}.json')`,
      'files(id,name)',
    );
  } catch (error) {
    logger.error('Error finding combat file:', error);
    return [];
  }
};

// Save combat session to Google Drive
export const saveCombatSession = async (session: CombatSession): Promise<void> => {
  try {
    logger.debug('💾 [saveCombatSession] Starting save operation...', {
      sessionId: session.id,
      isActive: session.isActive,
      participantCount: session.participants.length,
      round: session.round,
      currentParticipantId: session.currentParticipantId
    });

    // Check if session is inactive/ended - avoid saving ended sessions
    if (session.isActive === false) {
      logger.debug('⏸️ [saveCombatSession] Session is inactive, skipping save');
      return;
    }

    logger.debug('📁 [saveCombatSession] Getting combat folder ID...');
    const combatFolderId = await getCombatFolderId();
    logger.debug('📁 [saveCombatSession] Combat folder ID:', combatFolderId);
    
    const sessionData = JSON.stringify(session, null, 2);
    logger.debug('📄 [saveCombatSession] Session data length:', sessionData.length);
    
    logger.debug('🔍 [saveCombatSession] Looking for existing combat files...');
    // Find and delete any existing combat files to avoid duplicates
    const existingFiles = await findCombatFile(combatFolderId);
    logger.debug('📋 [saveCombatSession] Found existing files:', existingFiles.length);
    
    if (existingFiles.length > 0) {
      // Update the first file and delete any extras
      const fileId = existingFiles[0].id;
      logger.debug('✏️ [saveCombatSession] Updating existing file:', fileId);
      await gapiUtils.updateFileInFolder(fileId, COMBAT_FILE_NAME, sessionData, combatFolderId);
      logger.debug('✅ [saveCombatSession] File updated successfully');
      
      // Delete any duplicate files
      if (existingFiles.length > 1) {
        logger.debug('🧹 [saveCombatSession] Cleaning up duplicate files...');
        for (let i = 1; i < existingFiles.length; i++) {
          try {
            await gapiUtils.deleteFile(existingFiles[i].id);
            logger.debug(`🗑️ [saveCombatSession] Deleted duplicate combat file: ${existingFiles[i].name}`);
          } catch (error) {
            logger.error('❌ [saveCombatSession] Failed to delete duplicate file:', error);
          }
        }
      }
      
      logger.debug('✅ [saveCombatSession] Combat session updated successfully');
    } else {
      // Create new file only if none exists
      logger.debug('📝 [saveCombatSession] Creating new combat file...');
      await gapiUtils.createFileInFolder(combatFolderId, COMBAT_FILE_NAME, sessionData);
      logger.debug('✅ [saveCombatSession] Combat session saved successfully');
    }
  } catch (error) {
    logger.error('❌ [saveCombatSession] Failed to save combat session:', error);
    throw error;
  }
};

// Load combat session from Google Drive
export const loadCombatSession = async (): Promise<CombatSession | null> => {
  try {
    const combatFolderId = await getCombatFolderId();
    const files = await findCombatFile(combatFolderId);
    
    if (files.length === 0) {
      logger.debug('No combat session found');
      return null;
    }
    
    const fileId = files[0].id;
    const fileContent = await gapiUtils.readFileContent(fileId);
    
    if (!fileContent) {
      logger.debug('Combat session file is empty');
      return null;
    }
    
    const session = JSON.parse(fileContent) as CombatSession;
    
    // Ensure backward compatibility - migrate old format
    if ('currentTurnIndex' in session && !session.currentParticipantId) {
      // Old format: try to derive current participant from index
      const oldIndex = (session as unknown as Record<string, number>).currentTurnIndex || 0;
      const activeParticipants = session.participants.filter(p => !p.isDown);
      if (activeParticipants.length > 0 && oldIndex < activeParticipants.length) {
        session.currentParticipantId = activeParticipants[oldIndex].id;
      } else {
        session.currentParticipantId = activeParticipants[0]?.id || null;
      }
    }
    
    logger.debug('Combat session loaded successfully');
    return session;
  } catch (error) {
    logger.error('Failed to load combat session:', error);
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
    logger.debug('🗑️ [deleteCombatSession] Starting delete operation...');
    
    logger.debug('📁 [deleteCombatSession] Getting combat folder ID...');
    const combatFolderId = await getCombatFolderId();
    logger.debug('📁 [deleteCombatSession] Combat folder ID:', combatFolderId);
    
    logger.debug('🔍 [deleteCombatSession] Looking for combat files to delete...');
    const files = await findCombatFile(combatFolderId);
    logger.debug('📋 [deleteCombatSession] Found files to delete:', files.length);
    
    if (files.length === 0) {
      logger.debug('ℹ️ [deleteCombatSession] No combat session files found to delete');
      return;
    }
    
    // Delete all combat files to ensure cleanup
    for (const file of files) {
      try {
        logger.debug(`🗑️ [deleteCombatSession] Deleting file: ${file.name} (${file.id})`);
        await gapiUtils.deleteFile(file.id);
        logger.debug(`✅ [deleteCombatSession] Combat session file deleted: ${file.name}`);
      } catch (error) {
        logger.error(`❌ [deleteCombatSession] Failed to delete combat file ${file.name}:`, error);
        // Continue trying to delete other files even if one fails
      }
    }
    
    logger.debug('✅ [deleteCombatSession] Combat session cleanup completed');
  } catch (error) {
    logger.error('❌ [deleteCombatSession] Failed to delete combat session:', error);
    throw error;
  }
};

// ============================================================
// API-backed paths (native auth users)
// ============================================================

export const saveCombatSessionApi = async (session: CombatSession): Promise<void> => {
  await apiRequest('/combat', { method: 'POST', body: session });
};

export const loadCombatSessionApi = async (): Promise<CombatSession | null> => {
  try {
    return await apiRequest<CombatSession | null>('/combat');
  } catch {
    return null;
  }
};

export const deleteCombatSessionApi = async (): Promise<void> => {
  await apiRequest('/combat', { method: 'DELETE' });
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
