/**
 * Utilities for managing linked player characters (GM-side)
 */

import { LinkedCharacter, LinkedCharactersData } from '../../types/LinkedCharacter';
import { SharedStats } from '../../types/SharedStats';
import { handleApiRequest, ensureGameMasterFolderExists } from './index';
import logger from '../../utils/logger';

/** Typed response shape from gapi client calls */
interface GapiResponse {
  result: Record<string, unknown> & {
    files?: Array<{ id: string; name?: string; mimeType?: string }>;
    mimeType?: string;
  };
  body: string;
  status: number;
}

const LINKED_CHARACTERS_FILE = 'linked-characters.json';
const LINKED_CHARACTERS_VERSION = '1.0';

// Cache for linked characters data
let linkedCharactersCache: LinkedCharactersData | null = null;

/**
 * Extracts file ID from Google Drive share link
 * Supports formats:
 * - https://drive.google.com/file/d/{fileId}/view
 * - https://drive.google.com/open?id={fileId}
 */
export function extractFileIdFromLink(shareLink: string): string | null {
  logger.debug('[LinkedChars] Extracting file ID from:', shareLink);
  
  // Pattern 1: /file/d/{fileId}/view
  const pattern1 = /\/file\/d\/([a-zA-Z0-9_-]+)/;
  const match1 = shareLink.match(pattern1);
  if (match1) {
    logger.debug('[LinkedChars] Extracted file ID (pattern 1):', match1[1]);
    return match1[1];
  }
  
  // Pattern 2: /open?id={fileId}
  const pattern2 = /[?&]id=([a-zA-Z0-9_-]+)/;
  const match2 = shareLink.match(pattern2);
  if (match2) {
    logger.debug('[LinkedChars] Extracted file ID (pattern 2):', match2[1]);
    return match2[1];
  }
  
  logger.debug('[LinkedChars] No file ID found in link');
  return null;
}

/**
 * Validates a share link by extracting file ID and attempting to fetch metadata
 */
export async function validateShareLink(shareLink: string): Promise<{ valid: boolean; fileId?: string; error?: string }> {
  logger.debug('[LinkedChars] Validating share link');
  
  const fileId = extractFileIdFromLink(shareLink);
  if (!fileId) {
    return { valid: false, error: 'Invalid share link format' };
  }
  
  try {
    // Try to get file metadata
    const response = await handleApiRequest<GapiResponse>(() =>
      window.gapi.client.drive.files.get({
        fileId: fileId,
        fields: 'id,name,mimeType'
      })
    );
    
    if (response.result.mimeType !== 'application/json') {
      return { valid: false, error: 'Shared file is not a JSON file' };
    }
    
    logger.debug('[LinkedChars] Share link validated successfully');
    return { valid: true, fileId };
  } catch (error: unknown) {
    logger.error('[LinkedChars] Error validating link:', error);
    const apiError = error as { status?: number };
    if (apiError.status === 404) {
      return { valid: false, error: 'File not found. The link may be invalid or the file was deleted.' };
    } else if (apiError.status === 403) {
      return { valid: false, error: 'Cannot access file. Make sure the link has "Anyone with link can view" permissions.' };
    } else {
      return { valid: false, error: 'Network error. Please check your connection and try again.' };
    }
  }
}

/**
 * Fetches shared stats from a Google Drive file
 */
export async function fetchSharedStats(fileId: string): Promise<SharedStats> {
  logger.debug('[LinkedChars] Fetching shared stats for file:', fileId);
  
  try {
    const response = await handleApiRequest<GapiResponse>(() =>
      window.gapi.client.drive.files.get({
        fileId: fileId,
        alt: 'media'
      })
    );
    
    // Parse the JSON response
    let stats: SharedStats;
    if (typeof response.body === 'string') {
      stats = JSON.parse(response.body);
    } else {
      stats = response.body;
    }
    
    // Validate structure
    if (!stats.characterId || !stats.characterName || !stats.stats) {
      throw new Error('Invalid shared stats format');
    }
    
    logger.debug('[LinkedChars] Fetched stats for:', stats.characterName);
    return stats;
  } catch (error) {
    logger.error('[LinkedChars] Error fetching shared stats:', error);
    throw new Error('Failed to fetch character stats. The file may be invalid or inaccessible.');
  }
}

/**
 * Loads linked characters data from GameMaster folder
 */
export async function loadLinkedCharacters(): Promise<LinkedCharactersData> {
  logger.debug('[LinkedChars] Loading linked characters');
  
  // Return cached data if available
  if (linkedCharactersCache) {
    logger.debug('[LinkedChars] Returning cached data');
    return linkedCharactersCache;
  }
  
  try {
    const gmFolderId = await ensureGameMasterFolderExists();
    
    // Search for linked-characters.json
    const searchResponse = await handleApiRequest<GapiResponse>(() =>
      window.gapi.client.drive.files.list({
        q: `name='${LINKED_CHARACTERS_FILE}' and '${gmFolderId}' in parents and trashed=false`,
        fields: 'files(id, name)',
        spaces: 'drive'
      })
    );
    
    if (searchResponse.result.files && searchResponse.result.files.length > 0) {
      const fileId = searchResponse.result.files[0].id;
      logger.debug('[LinkedChars] Found existing file:', fileId);
      
      // Fetch file content
      const contentResponse = await handleApiRequest<GapiResponse>(() =>
        window.gapi.client.drive.files.get({
          fileId: fileId,
          alt: 'media'
        })
      );
      
      let data: LinkedCharactersData;
      if (typeof contentResponse.body === 'string') {
        data = JSON.parse(contentResponse.body);
      } else {
        data = contentResponse.body;
      }
      
      linkedCharactersCache = data;
      logger.debug('[LinkedChars] Loaded', data.linkedCharacters.length, 'linked characters');
      return data;
    } else {
      // Create new empty data structure
      logger.debug('[LinkedChars] No existing file, creating new data structure');
      const newData: LinkedCharactersData = {
        version: LINKED_CHARACTERS_VERSION,
        linkedCharacters: [],
        lastUpdated: new Date().toISOString()
      };
      
      linkedCharactersCache = newData;
      return newData;
    }
  } catch (error) {
    logger.error('[LinkedChars] Error loading linked characters:', error);
    
    // Return empty data on error
    const emptyData: LinkedCharactersData = {
      version: LINKED_CHARACTERS_VERSION,
      linkedCharacters: [],
      lastUpdated: new Date().toISOString()
    };
    
    linkedCharactersCache = emptyData;
    return emptyData;
  }
}

/**
 * Saves linked characters data to GameMaster folder
 */
export async function saveLinkedCharacters(data: LinkedCharactersData): Promise<void> {
  logger.debug('[LinkedChars] Saving linked characters');
  
  try {
    const gmFolderId = await ensureGameMasterFolderExists();
    
    // Update timestamp
    data.lastUpdated = new Date().toISOString();
    
    // Update cache
    linkedCharactersCache = data;
    
    const fileContent = JSON.stringify(data, null, 2);
    
    // Check if file exists
    const searchResponse = await handleApiRequest<GapiResponse>(() =>
      window.gapi.client.drive.files.list({
        q: `name='${LINKED_CHARACTERS_FILE}' and '${gmFolderId}' in parents and trashed=false`,
        fields: 'files(id)',
        spaces: 'drive'
      })
    );
    
    if (searchResponse.result.files && searchResponse.result.files.length > 0) {
      // Update existing file
      const fileId = searchResponse.result.files[0].id;
      logger.debug('[LinkedChars] Updating existing file:', fileId);
      
      await handleApiRequest(() =>
        window.gapi.client.request({
          path: `/upload/drive/v3/files/${fileId}`,
          method: 'PATCH',
          params: {
            uploadType: 'media'
          },
          headers: {
            'Content-Type': 'application/json'
          },
          body: fileContent
        })
      );
    } else {
      // Create new file
      logger.debug('[LinkedChars] Creating new file');
      
      const boundary = '-------314159265358979323846';
      const delimiter = "\r\n--" + boundary + "\r\n";
      const close_delim = "\r\n--" + boundary + "--";
      
      const metadata = {
        name: LINKED_CHARACTERS_FILE,
        mimeType: 'application/json',
        parents: [gmFolderId]
      };
      
      const multipartRequestBody =
        delimiter +
        'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
        JSON.stringify(metadata) +
        delimiter +
        'Content-Type: application/json\r\n\r\n' +
        fileContent +
        close_delim;
      
      await handleApiRequest(() =>
        window.gapi.client.request({
          path: '/upload/drive/v3/files',
          method: 'POST',
          params: {
            uploadType: 'multipart',
            fields: 'id'
          },
          headers: {
            'Content-Type': 'multipart/related; boundary="' + boundary + '"'
          },
          body: multipartRequestBody
        })
      );
    }
    
    logger.debug('[LinkedChars] Linked characters saved successfully');
  } catch (error) {
    logger.error('[LinkedChars] Error saving linked characters:', error);
    throw error;
  }
}

/**
 * Adds a new linked character
 */
export async function addLinkedCharacter(shareLink: string): Promise<LinkedCharacter> {
  logger.debug('[LinkedChars] Adding linked character');
  
  // Validate link
  const validation = await validateShareLink(shareLink);
  if (!validation.valid || !validation.fileId) {
    throw new Error(validation.error || 'Invalid share link');
  }
  
  // Fetch initial stats
  const stats = await fetchSharedStats(validation.fileId);
  
  // Load existing data
  const data = await loadLinkedCharacters();
  
  // Check if already linked
  const existing = data.linkedCharacters.find((c: LinkedCharacter) => c.shareFileId === validation.fileId);
  if (existing) {
    throw new Error(`Character "${existing.name}" is already linked with this file`);
  }
  
  // Create new linked character
  const newCharacter: LinkedCharacter = {
    id: `linked-${Date.now()}`,
    name: stats.characterName,
    shareFileId: validation.fileId,
    shareLink: shareLink,
    lastFetched: new Date().toISOString(),
    status: 'connected',
    stats: stats
  };
  
  // Add to data
  data.linkedCharacters.push(newCharacter);
  
  // Save
  await saveLinkedCharacters(data);
  
  logger.debug('[LinkedChars] Added linked character:', newCharacter.name);
  return newCharacter;
}

/**
 * Removes a linked character
 */
export async function removeLinkedCharacter(linkId: string): Promise<void> {
  logger.debug('[LinkedChars] Removing linked character:', linkId);
  
  const data = await loadLinkedCharacters();
  
  // Remove character
  data.linkedCharacters = data.linkedCharacters.filter((c: LinkedCharacter) => c.id !== linkId);
  
  // Save
  await saveLinkedCharacters(data);
  
  logger.debug('[LinkedChars] Removed linked character');
}

/**
 * Updates stats for a specific linked character
 */
export async function updateLinkedCharacterStats(linkId: string): Promise<SharedStats> {
  logger.debug('[LinkedChars] Updating stats for:', linkId);
  
  const data = await loadLinkedCharacters();
  
  // Find character
  const character = data.linkedCharacters.find((c: LinkedCharacter) => c.id === linkId);
  if (!character) {
    throw new Error('Linked character not found');
  }
  
  try {
    // Fetch latest stats
    const stats = await fetchSharedStats(character.shareFileId);
    
    // Update character
    character.stats = stats;
    character.lastFetched = new Date().toISOString();
    character.status = 'connected';
    character.name = stats.characterName; // Update name in case it changed
    
    // Save
    await saveLinkedCharacters(data);
    
    logger.debug('[LinkedChars] Updated stats for:', stats.characterName);
    return stats;
  } catch (error) {
    logger.error('[LinkedChars] Error updating stats:', error);
    
    // Mark as disconnected
    character.status = 'disconnected';
    await saveLinkedCharacters(data);
    
    throw error;
  }
}

/**
 * Refreshes all linked characters
 */
export async function refreshAllLinkedCharacters(): Promise<void> {
  logger.debug('[LinkedChars] Refreshing all linked characters');
  
  const data = await loadLinkedCharacters();
  
  // Refresh all in parallel
  const refreshPromises = data.linkedCharacters.map(async (character: LinkedCharacter) => {
    try {
      const stats = await fetchSharedStats(character.shareFileId);
      character.stats = stats;
      character.lastFetched = new Date().toISOString();
      character.status = 'connected';
      character.name = stats.characterName;
    } catch (error) {
      logger.error(`[LinkedChars] Failed to refresh ${character.name}:`, error);
      character.status = 'disconnected';
    }
  });
  
  await Promise.all(refreshPromises);
  
  // Save updated data
  await saveLinkedCharacters(data);
  
  logger.debug('[LinkedChars] Refreshed all linked characters');
}

/**
 * Clears the linked characters cache
 */
export function clearLinkedCharactersCache(): void {
  linkedCharactersCache = null;
}
