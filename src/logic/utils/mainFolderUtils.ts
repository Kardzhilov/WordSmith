import { handleApiRequest } from "./apiRequestHandler";
import { getFolderInfo } from "./driveFolderUtils";
import logger from '../../utils/logger';
import { FOLDER_LOCK_STALE_THRESHOLD_MS, FOLDER_LOCK_RETRY_DELAY_MS } from '../../config/constants';

// Ensure the main WordSmith folder exists, creating it if needed
export const ensureMainFolderExists = async (folderName: string = 'WordSmith'): Promise<string> => {
    // Create a cache key for the folder ID in localStorage
    const FOLDER_ID_CACHE_KEY = 'wordsmith_main_folder_id';
    // Create a lock key to prevent concurrent folder creation
    const FOLDER_CREATION_LOCK_KEY = 'wordsmith_folder_creation_lock';
    
    return handleApiRequest(async () => {
        try {
            // First check if we have a cached folder ID in localStorage
            const cachedFolderId = localStorage.getItem(FOLDER_ID_CACHE_KEY);
            
            // If we have a cached ID, verify it still exists and is valid
            if (cachedFolderId) {
                try {
                    // Verify the folder still exists
                    const folderInfo = await getFolderInfo(cachedFolderId);
                    
                    if (folderInfo && folderInfo.name === folderName) {
                        logger.debug(`Using cached folder ID for '${folderName}'`);
                        return cachedFolderId;
                    } else {
                        logger.debug(`Cached folder ID is invalid or has a different name, fetching again`);
                        // Clear invalid cache
                        localStorage.removeItem(FOLDER_ID_CACHE_KEY);
                    }
                } catch (error) {
                    logger.warn(`Cached folder ID is no longer valid, fetching again`, error);
                    // Clear invalid cache
                    localStorage.removeItem(FOLDER_ID_CACHE_KEY);
                }
            }
            
            // Check if another request is already creating a folder
            const folderLock = localStorage.getItem(FOLDER_CREATION_LOCK_KEY);
            if (folderLock) {
                // If the lock is older than 30 seconds, it's probably stale
                const lockTime = parseInt(folderLock, 10);
                const now = Date.now();
                if (now - lockTime < FOLDER_LOCK_STALE_THRESHOLD_MS) {
                    logger.debug('Another request is already creating the folder, waiting...');
                    // Wait and check if the folder is created
                    await new Promise(resolve => setTimeout(resolve, FOLDER_LOCK_RETRY_DELAY_MS));
                    return ensureMainFolderExists(folderName);
                } else {
                    logger.debug('Found stale lock, clearing it');
                    localStorage.removeItem(FOLDER_CREATION_LOCK_KEY);
                }
            }
            
            // Set a lock before we search/create folders
            localStorage.setItem(FOLDER_CREATION_LOCK_KEY, Date.now().toString());
            
            try {
                // Check if folder already exists
                const query = `name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
                
                const response = await window.gapi.client.drive.files.list({
                    q: query,
                    fields: 'files(id, name, createdTime)',
                    spaces: 'drive',
                });
                
                const folders = response.result.files;
                
                if (folders && folders.length > 0) {
                    logger.debug(`Found ${folders.length} folders named '${folderName}'`);
                    
                    // If multiple folders exist, we need to determine which one to use
                    if (folders.length > 1) {
                        logger.debug(`Multiple '${folderName}' folders found, checking contents`);
                        
                        // First, try to find a folder that has a misc subfolder
                        for (const folder of folders) {
                            // Check if this folder has a misc subfolder (which would indicate it's our main folder)
                            const miscResponse = await window.gapi.client.drive.files.list({
                                q: `name='misc' and mimeType='application/vnd.google-apps.folder' and '${folder.id}' in parents and trashed=false`,
                                fields: 'files(id)'
                            });
                            
                            if (miscResponse.result.files && miscResponse.result.files.length > 0) {
                                logger.debug(`Using folder with misc subfolder: ${folder.id}`);
                                // Cache this folder ID
                                localStorage.setItem(FOLDER_ID_CACHE_KEY, folder.id);
                                localStorage.removeItem(FOLDER_CREATION_LOCK_KEY);
                                return folder.id;
                            }
                        }
                        
                        // Next, try to find a folder that already has character data
                        for (const folder of folders) {
                            // Check if this folder has character files
                            const filesResponse = await window.gapi.client.drive.files.list({
                                q: `'${folder.id}' in parents and mimeType != 'application/vnd.google-apps.folder' and trashed=false`,
                                fields: 'files(id, name)',
                            });
                            
                            if (filesResponse.result.files && filesResponse.result.files.length > 0) {
                                logger.debug(`Using folder with existing files: ${folder.id}`);
                                // Cache this folder ID
                                localStorage.setItem(FOLDER_ID_CACHE_KEY, folder.id);
                                localStorage.removeItem(FOLDER_CREATION_LOCK_KEY);
                                return folder.id;
                            }
                        }
                        
                        // If no folder with content found, use the oldest folder as it's likely the original
                        folders.sort((a: {createdTime: string}, b: {createdTime: string}) => {
                            return new Date(a.createdTime).getTime() - new Date(b.createdTime).getTime();
                        });
                        
                        const oldestFolderId = folders[0].id;
                        logger.debug(`Using oldest folder: ${oldestFolderId}`);
                        // Cache this folder ID
                        localStorage.setItem(FOLDER_ID_CACHE_KEY, oldestFolderId);
                        localStorage.removeItem(FOLDER_CREATION_LOCK_KEY);
                        return oldestFolderId;
                    }
                    
                    // If only one folder exists, use it
                    const folderId = folders[0].id;
                    logger.debug(`Using folder: ${folderId}`);
                    // Cache this folder ID
                    localStorage.setItem(FOLDER_ID_CACHE_KEY, folderId);
                    localStorage.removeItem(FOLDER_CREATION_LOCK_KEY);
                    return folderId;
                } else {
                    // Create a new folder
                    const fileMetadata = {
                        name: folderName,
                        mimeType: 'application/vnd.google-apps.folder',
                    };
                    
                    const folderResponse = await window.gapi.client.drive.files.create({
                        resource: fileMetadata,
                        fields: 'id',
                    });
                    
                    logger.debug(`Folder '${folderName}' created.`);
                    
                    const newFolderId = folderResponse.result.id;
                    // Cache the new folder ID
                    localStorage.setItem(FOLDER_ID_CACHE_KEY, newFolderId);
                    localStorage.removeItem(FOLDER_CREATION_LOCK_KEY);
                    return newFolderId;
                }
            } finally {
                // Always clear the lock when done
                localStorage.removeItem(FOLDER_CREATION_LOCK_KEY);
            }
        } catch (error) {
            logger.error(`Error ensuring folder '${folderName}' exists:`, error);
            // Clear the lock on error
            localStorage.removeItem(FOLDER_CREATION_LOCK_KEY);
            throw error;
        }
    });
};
