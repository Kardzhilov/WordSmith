/**
 * Utilities for sharing character stats with Game Masters
 * Handles creating, updating, and managing shared stats files
 */

import { Character } from '../../types/Character';
import { SharedStats, CharacterSharingInfo } from '../../types/SharedStats';
import { ensureMainFolderExists } from './mainFolderUtils';
import { handleApiRequest } from './apiRequestHandler';
import logger from '../../utils/logger';

/** Typed response shape from gapi client calls */
interface GapiResponse {
  result: Record<string, unknown> & {
    files?: Array<{ id: string; name?: string }>;
    id?: string;
    name?: string;
  };
  body: string;
  status: number;
}

const SHARE_FOLDER_NAME = 'share';
const SHARE_FOLDER_CACHE_KEY = 'wordsmith_share_folder_id';

/**
 * Ensures the share folder exists in the user's Drive
 * Returns the folder ID
 */
export async function ensureShareFolderExists(): Promise<string> {
  logger.debug('[ShareStats] Ensuring share folder exists...');
  
  // Check cache first
  const cachedId = localStorage.getItem(SHARE_FOLDER_CACHE_KEY);
  if (cachedId) {
    try {
      // Verify the cached folder still exists
      await window.gapi.client.drive.files.get({
        fileId: cachedId,
        fields: 'id, name'
      });
      logger.debug('[ShareStats] Using cached share folder ID:', cachedId);
      return cachedId;
    } catch (_error) {
      logger.debug('[ShareStats] Cached folder not found, will create new one');
      localStorage.removeItem(SHARE_FOLDER_CACHE_KEY);
    }
  }

  // Get main WordSmith folder
  const mainFolderId = await ensureMainFolderExists();

  // Search for existing share folder
  const searchResponse = await handleApiRequest<GapiResponse>(() =>
    window.gapi.client.drive.files.list({
      q: `name='${SHARE_FOLDER_NAME}' and '${mainFolderId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`,
      fields: 'files(id, name)',
      spaces: 'drive'
    })
  );

  if (searchResponse.result.files && searchResponse.result.files.length > 0) {
    const folderId = searchResponse.result.files[0].id!;
    logger.debug('[ShareStats] Found existing share folder:', folderId);
    localStorage.setItem(SHARE_FOLDER_CACHE_KEY, folderId);
    return folderId;
  }

  // Create new share folder
  logger.debug('[ShareStats] Creating new share folder...');
  const createResponse = await handleApiRequest<GapiResponse>(() =>
    window.gapi.client.drive.files.create({
      resource: {
        name: SHARE_FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
        parents: [mainFolderId]
      },
      fields: 'id'
    })
  );

  const folderId = createResponse.result.id!;
  logger.debug('[ShareStats] Created share folder:', folderId);
  localStorage.setItem(SHARE_FOLDER_CACHE_KEY, folderId);
  return folderId;
}

/**
 * Converts a Character to SharedStats format
 */
function characterToSharedStats(character: Character): SharedStats {
  return {
    version: '1.0',
    lastUpdated: new Date().toISOString(),
    characterId: character.id || '',
    characterName: character.name || 'Unknown',
    species: character.species || '',
    level: character.level || 1,
    xp: character.xp || 0,
    stats: {
      health: {
        current: character.currentHealth || 0,
        max: character.maxHealth || 0
      },
      stamina: {
        current: character.currentStamina || 0,
        max: character.maxStamina || 0
      },
      defence: character.defense || 0,
      regen: character.regenerationRate || 0,
      speed: character.speed || 0
    },
    words: character.words || []
  };
}

/**
 * Enables stat sharing for a character
 * Creates a shared stats file and returns the shareable link
 */
export async function enableStatSharing(character: Character): Promise<CharacterSharingInfo> {
  logger.debug('[ShareStats] Enabling stat sharing for:', character.name);

  if (!character.id) {
    throw new Error('Character must have an ID to enable sharing');
  }

  // Ensure share folder exists
  const shareFolderId = await ensureShareFolderExists();

  // Create shared stats data
  const sharedStats = characterToSharedStats(character);
  const fileName = `${character.name}-stats.json`;

  // Create file with multipart upload
  const fileContent = JSON.stringify(sharedStats, null, 2);
  const boundary = '-------314159265358979323846';
  const delimiter = "\r\n--" + boundary + "\r\n";
  const close_delim = "\r\n--" + boundary + "--";

  const metadata = {
    name: fileName,
    mimeType: 'application/json',
    parents: [shareFolderId]
  };

  const multipartRequestBody =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    'Content-Type: application/json\r\n\r\n' +
    fileContent +
    close_delim;

  logger.debug('[ShareStats] Creating shared stats file...');
  const createResponse = await handleApiRequest<GapiResponse>(() =>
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

  const fileId = createResponse.result.id!;
  logger.debug('[ShareStats] Created shared stats file:', fileId);

  // Set permissions - anyone with link can read
  logger.debug('[ShareStats] Setting file permissions...');
  await handleApiRequest(() =>
    window.gapi.client.drive.permissions.create({
      fileId: fileId,
      resource: {
        role: 'reader',
        type: 'anyone'
      }
    })
  );

  // Generate share link
  const shareLink = `https://drive.google.com/file/d/${fileId}/view`;
  
  logger.debug('[ShareStats] Stat sharing enabled successfully');
  logger.debug('[ShareStats] Share link:', shareLink);

  return {
    isSharing: true,
    shareFileId: fileId,
    shareLink: shareLink,
    lastShared: new Date().toISOString()
  };
}

/**
 * Disables stat sharing for a character
 * Optionally deletes the shared stats file
 */
export async function disableStatSharing(
  sharingInfo: CharacterSharingInfo,
  deleteFile: boolean = false
): Promise<void> {
  logger.debug('[ShareStats] Disabling stat sharing...');

  if (!sharingInfo.shareFileId) {
    logger.debug('[ShareStats] No share file ID found, nothing to disable');
    return;
  }

  if (deleteFile) {
    try {
      logger.debug('[ShareStats] Deleting shared stats file:', sharingInfo.shareFileId);
      await handleApiRequest(() =>
        window.gapi.client.drive.files.delete({
          fileId: sharingInfo.shareFileId!
        })
      );
      logger.debug('[ShareStats] Shared stats file deleted');
    } catch (error) {
      logger.error('[ShareStats] Error deleting shared file:', error);
      // Don't throw - we still want to disable sharing locally even if delete fails
    }
  }

  logger.debug('[ShareStats] Stat sharing disabled');
}

/**
 * Updates the shared stats file with current character data
 * Throttled to prevent excessive API calls
 */
let lastUpdateTime = 0;
const UPDATE_THROTTLE_MS = 5000; // 5 seconds

export async function updateSharedStats(
  character: Character,
  sharingInfo: CharacterSharingInfo,
  force: boolean = false
): Promise<void> {
  if (!sharingInfo.isSharing || !sharingInfo.shareFileId) {
    logger.debug('[ShareStats] Sharing not enabled, skipping update');
    return;
  }

  // Throttle updates unless forced
  const now = Date.now();
  if (!force && now - lastUpdateTime < UPDATE_THROTTLE_MS) {
    logger.debug('[ShareStats] Update throttled, skipping');
    return;
  }
  lastUpdateTime = now;

  logger.debug('[ShareStats] Updating shared stats for:', character.name);

  try {
    // Check if character name has changed and update file name
    const expectedFileName = `${character.name}-stats.json`;
    const fileMetadata = await handleApiRequest<GapiResponse>(() =>
      window.gapi.client.drive.files.get({
        fileId: sharingInfo.shareFileId!,
        fields: 'name'
      })
    );

    if (fileMetadata.result.name !== expectedFileName) {
      logger.debug('[ShareStats] Character name changed, renaming file from', fileMetadata.result.name, 'to', expectedFileName);
      await handleApiRequest(() =>
        window.gapi.client.drive.files.update({
          fileId: sharingInfo.shareFileId!,
          resource: {
            name: expectedFileName
          }
        })
      );
    }

    // Create updated stats
    const sharedStats = characterToSharedStats(character);
    const fileContent = JSON.stringify(sharedStats, null, 2);

    // Update file using simple upload
    await handleApiRequest(() =>
      window.gapi.client.request({
        path: `/upload/drive/v3/files/${sharingInfo.shareFileId}`,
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

    logger.debug('[ShareStats] Shared stats updated successfully');
  } catch (error) {
    logger.error('[ShareStats] Error updating shared stats:', error);
    // Don't throw - this is a background operation
  }
}

/**
 * Gets the current share link for a character
 */
export async function getShareLink(sharingInfo: CharacterSharingInfo): Promise<string | null> {
  if (!sharingInfo.isSharing || !sharingInfo.shareFileId) {
    return null;
  }

  // Return cached link if available
  if (sharingInfo.shareLink) {
    return sharingInfo.shareLink;
  }

  // Generate link from file ID
  return `https://drive.google.com/file/d/${sharingInfo.shareFileId}/view`;
}

/**
 * Verifies that a shared stats file exists and is accessible
 */
export async function verifySharedStatsFile(fileId: string): Promise<boolean> {
  try {
    await handleApiRequest(() =>
      window.gapi.client.drive.files.get({
        fileId: fileId,
        fields: 'id, name'
      })
    );
    return true;
  } catch (error) {
    logger.error('[ShareStats] File verification failed:', error);
    return false;
  }
}
