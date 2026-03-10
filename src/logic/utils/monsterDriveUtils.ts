import { handleApiRequest } from "./apiRequestHandler";
import { ensureGameMasterFolderExists } from "./driveFolderUtils";
import { Monster } from "../../types/Monster";
import { getAccessToken } from "./authTokenUtils";
import {
  findOrCreateFolder,
  createFileMultipart,
  updateFile,
  readFileRaw,
  listFiles,
  deleteFile as driveDeleteFile,
  moveFile,
} from "../../services/driveService";
import logger from '../../utils/logger';

export interface GoogleDriveMonster extends Monster {
  _sourceFile: string;
  _rank: string;
  _driveFileId: string;
  _isUserCreated: true;
}

/**
 * Ensure a rank-specific sub-folder exists inside the GameMaster folder.
 */
const ensureRankFolder = async (rank: string, gameMasterFolderId: string): Promise<string> =>
  findOrCreateFolder({ name: rank, parentId: gameMasterFolderId });

/**
 * Save a monster to Google Drive as a JSON file inside its rank folder.
 */
export const saveMonsterToDrive = async (monster: Monster): Promise<string> => {
  return handleApiRequest(async () => {
    const accessToken = getAccessToken();
    if (!accessToken) {
      throw new Error('User is not authenticated. Please sign in to save monsters.');
    }

    const gameMasterFolderId = await ensureGameMasterFolderExists();
    const rankFolderId = await ensureRankFolder(monster.rank, gameMasterFolderId);

    return createFileMultipart(`${monster.name}.json`, monster, rankFolderId);
  });
};

/**
 * Update an existing monster file in Google Drive.
 */
export const updateMonsterInDrive = async (fileId: string, monster: Monster): Promise<void> => {
  return handleApiRequest(async () => {
    const accessToken = getAccessToken();
    if (!accessToken) {
      throw new Error('User is not authenticated. Please sign in to update monsters.');
    }

    await updateFile(fileId, monster, 'application/json');
  });
};

/**
 * Load all user-created monsters from Google Drive (across all rank folders).
 */
export const loadMonstersFromDrive = async (): Promise<GoogleDriveMonster[]> => {
  return handleApiRequest(async () => {
    const accessToken = getAccessToken();
    if (!accessToken) {
      logger.warn('User is not authenticated. Skipping Google Drive monster loading.');
      return [];
    }

    const gameMasterFolderId = await ensureGameMasterFolderExists();
    const ranks = ['F', 'E', 'D', 'C', 'B', 'A', 'S'];
    const monsters: GoogleDriveMonster[] = [];

    for (const rank of ranks) {
      // Check if rank folder exists (don't create one just to read)
      const rankFolders = await listFiles(
        gameMasterFolderId,
        `name = '${rank}' and mimeType = 'application/vnd.google-apps.folder'`,
        'files(id,name)',
      );
      if (rankFolders.length === 0) continue;

      const rankFolderId = rankFolders[0].id;

      // Get all JSON files in the rank folder
      const files = await listFiles(
        rankFolderId,
        "mimeType = 'application/json'",
        'files(id,name)',
      );

      for (const file of files) {
        try {
          const body = await readFileRaw(file.id);
          const monster = JSON.parse(body) as Monster;

          monsters.push({
            ...monster,
            _sourceFile: file.name,
            _rank: rank,
            _driveFileId: file.id,
            _isUserCreated: true,
          });
        } catch (error) {
          logger.error(`Error loading monster file ${file.name}:`, error);
        }
      }
    }

    logger.debug(`Loaded ${monsters.length} monsters from Google Drive`);
    return monsters;
  });
};

/**
 * Copy a monster to a new file with a different name.
 */
export const copyMonsterInDrive = async (
  originalMonster: GoogleDriveMonster,
  newName: string,
): Promise<string> => {
  const copiedMonster: Monster = { ...originalMonster, name: newName };
  return saveMonsterToDrive(copiedMonster);
};

/**
 * Delete a monster file from Google Drive.
 */
export const deleteMonsterFromDrive = async (fileId: string): Promise<void> => {
  return handleApiRequest(async () => {
    await driveDeleteFile(fileId);
  });
};

/**
 * Rename a monster file in Google Drive.
 */
export const renameMonsterFile = async (fileId: string, newName: string): Promise<void> => {
  return handleApiRequest(async () => {
    await window.gapi.client.drive.files.update({
      fileId,
      resource: { name: `${newName}.json` },
    });
  });
};

/**
 * Move a monster file to a different rank folder.
 */
export const moveMonsterToRankFolder = async (fileId: string, newRank: string): Promise<void> => {
  return handleApiRequest(async () => {
    const gameMasterFolderId = await ensureGameMasterFolderExists();
    const newRankFolderId = await ensureRankFolder(newRank, gameMasterFolderId);
    await moveFile(fileId, newRankFolderId);
  });
};
