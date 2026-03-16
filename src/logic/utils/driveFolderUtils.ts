import { handleApiRequest } from "./apiRequestHandler";
import { DriveFile, DriveFolder } from "./types";
import { ensureMainFolderExists } from "./mainFolderUtils";
import { findOrCreateFolder } from "../../services/driveService";
import logger from '../../utils/logger';

/**
 * Ensure a folder with the given name exists, creating it if needed.
 * Delegates to the centralized {@link findOrCreateFolder} helper.
 */
export const ensureFolderExists = async (
    folderName: string,
    parentFolderId?: string,
): Promise<string> => {
    return findOrCreateFolder({ name: folderName, parentId: parentFolderId });
};

/**
 * Ensure the "misc" sub-folder exists inside the main WordSmith folder.
 */
export const ensureMiscFolderExists = async (mainFolderId: string): Promise<string> => {
    return findOrCreateFolder({ name: 'misc', parentId: mainFolderId });
};

/**
 * Ensure the "Images" sub-folder exists inside the main WordSmith folder.
 */
export const ensureImagesFolderExists = async (): Promise<string> => {
    const mainFolderId = await ensureMainFolderExists();
    return findOrCreateFolder({
        name: 'Images',
        parentId: mainFolderId,
        cacheKey: 'wordsmith_images_folder_id',
    });
};

export const getFolderInfo = async (folderId: string): Promise<DriveFolder | null> => {
    return handleApiRequest(async () => {
        try {
            const response = await window.gapi.client.drive.files.get({
                fileId: folderId,
                fields: 'id,name,mimeType',
            });
            
            return response.result;
        } catch (error) {
            logger.error("Error getting folder info:", error);
            return null;
        }
    });
};

// Ensure the main WordSmith folder exists, creating it if needed
// Re-export ensureMainFolderExists from mainFolderUtils module
export { ensureMainFolderExists } from './mainFolderUtils';

// Fetch files from a specific folder
export const fetchFilesFromFolder = async (folderId: string, query?: string): Promise<DriveFile[]> => {
    return handleApiRequest(async () => {
        try {
            const queryToUse = query || "mimeType != 'application/vnd.google-apps.folder' and trashed=false";
            const finalQuery = `${queryToUse} and '${folderId}' in parents`;
            
            const response = await window.gapi.client.drive.files.list({
                q: finalQuery,
                fields: "*",
                orderBy: "modifiedTime desc", // Sort by last edited time in descending order
            });
            
            // Process the file results (e.g., remove .txt extension)
            const files = response.result.files.map((file: DriveFile) => ({
                ...file,
                name: file.name.replace(/\.txt$/, '') // Remove .txt extension
            }));
            
            return files;
        } catch (error) {
            logger.error("Error fetching files from folder:", error);
            throw error;
        }
    });
};

export const fetchFiles = async (query?: string) => {
    return handleApiRequest(async () => {
        try {
            // First get the main folder ID
            const mainFolderId = await ensureMainFolderExists();
            
            if (!mainFolderId) {
                logger.debug("Couldn't create or find the main folder");
                return []; // Return empty array, no files yet
            }
            
            // Then get the misc folder ID (to exclude it)
            const miscFolderResponse = await window.gapi.client.drive.files.list({
                q: `name='misc' and mimeType='application/vnd.google-apps.folder' and '${mainFolderId}' in parents and trashed=false`,
                fields: "files(id)"
            });
            
            const miscFolderId = miscFolderResponse.result.files?.[0]?.id;
            
            // Build the query to exclude files from misc folder
            const queryToUse = query || `mimeType != 'application/vnd.google-apps.folder' and trashed=false and '${mainFolderId}' in parents`;
            
            // If misc folder exists, exclude its contents using the correct syntax
            if (miscFolderId) {
                // We can't directly use 'not in parents', we need to use a different approach
                // Instead of fetching files from misc folder separately and filtering in code
                const miscFiles = await fetchFilesFromFolder(miscFolderId);
                
                // Fetch all files from main folder
                const response = await window.gapi.client.drive.files.list({
                    q: queryToUse,
                    fields: "*",
                    orderBy: "modifiedTime desc", // Sort by last edited time in descending order
                });
                
                logger.debug("Files fetched response:", response);
                
                // Filter out files that are in misc folder using their IDs
                const miscFileIds = new Set(miscFiles.map((file: { id: string }) => file.id));
                const files = response.result.files
                    .filter((file: { id: string }) => !miscFileIds.has(file.id))
                    .map((file: { name: string; [key: string]: unknown }) => ({
                        ...file,
                        name: file.name.replace(/\.txt$/, '') // Remove .txt extension
                    }));
                
                logger.debug("Character files fetched:", files);
                return files;
            } else {
                // Just fetch files from main folder if no misc folder exists
                const response = await window.gapi.client.drive.files.list({
                    q: queryToUse,
                    fields: "*",
                    orderBy: "modifiedTime desc", // Sort by last edited time in descending order
                });
                
                logger.debug("Files fetched response:", response);
                
                const files = response.result.files
                    .map((file: { name: string; [key: string]: unknown }) => ({
                        ...file,
                        name: file.name.replace(/\.txt$/, '') // Remove .txt extension
                    }));
                
                logger.debug("Character files fetched:", files);
                return files;
            }
        } catch (error) {
            logger.error("Error fetching files:", error);
            throw error;
        }
    });
};

// Store active promises to prevent concurrent calls
let gameMasterFolderPromise: Promise<string> | null = null;

/**
 * Ensure the "GameMaster" folder exists inside the main WordSmith folder.
 *
 * Uses a promise-dedup guard so concurrent calls share one in-flight request,
 * and the centralized {@link findOrCreateFolder} caching for cross-tab safety.
 */
export const ensureGameMasterFolderExists = async (): Promise<string> => {
    if (gameMasterFolderPromise) {
        return gameMasterFolderPromise;
    }

    gameMasterFolderPromise = (async () => {
        try {
            const mainFolderId = await ensureMainFolderExists();
            return await findOrCreateFolder({
                name: 'GameMaster',
                parentId: mainFolderId,
                cacheKey: 'wordsmith_gamemaster_folder_id',
            });
        } finally {
            gameMasterFolderPromise = null;
        }
    })();

    return gameMasterFolderPromise;
};
