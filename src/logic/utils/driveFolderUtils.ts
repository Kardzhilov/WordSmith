import { handleApiRequest } from "./apiRequestHandler";
import { DriveFile, DriveFolder } from "./types";
import { ensureMainFolderExists } from "./mainFolderUtils";

export const ensureFolderExists = async (
    folderName: string, 
    parentFolderId?: string
) => {
    return handleApiRequest(async () => {
        try {
            // Check if folder already exists
            let query = `name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
            
            if (parentFolderId) {
                query += ` and '${parentFolderId}' in parents`;
            }
            
            const response = await window.gapi.client.drive.files.list({
                q: query,
                fields: "files(id, name)",
                spaces: "drive",
            });
            
            const folders = response.result.files;
            
            if (folders && folders.length > 0) {
                // Use the first folder found
                console.log(`Folder '${folderName}' already exists.`);
                return folders[0].id;
            } else {
                // Create a new folder
                const fileMetadata = {
                    name: folderName,
                    mimeType: "application/vnd.google-apps.folder",
                    parents: parentFolderId ? [parentFolderId] : undefined
                };
                
                const folderResponse = await window.gapi.client.drive.files.create({
                    resource: fileMetadata,
                    fields: "id",
                });
                
                console.log(`Folder '${folderName}' created.`);
                return folderResponse.result.id;
            }
        } catch (error) {
            console.error(`Error ensuring folder '${folderName}' exists:`, error);
            throw error;
        }
    });
};

export const ensureMiscFolderExists = async (mainFolderId: string) => {
    return handleApiRequest(async () => {
        try {
            const response = await window.gapi.client.drive.files.list({
                q: `name='misc' and mimeType='application/vnd.google-apps.folder' and '${mainFolderId}' in parents and trashed=false`,
                fields: "files(id, name)",
            });
            
            const existingFolder = response.result.files?.[0];
            if (existingFolder) {
                return existingFolder.id;
            }
            
            // Create the folder if it doesn't exist
            const createResponse = await window.gapi.client.drive.files.create({
                resource: {
                    name: "misc",
                    mimeType: "application/vnd.google-apps.folder",
                    parents: [mainFolderId],
                },
                fields: "id",
            });
            
            return createResponse.result.id;
        } catch (error) {
            console.error("Error checking or creating misc folder:", error);
            throw error;
        }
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
            console.error("Error getting folder info:", error);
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
            console.error("Error fetching files from folder:", error);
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
                console.log("Couldn't create or find the main folder");
                return []; // Return empty array, no files yet
            }
            
            // Then get the misc folder ID (to exclude it)
            const miscFolderResponse = await window.gapi.client.drive.files.list({
                q: `name='misc' and mimeType='application/vnd.google-apps.folder' and '${mainFolderId}' in parents and trashed=false`,
                fields: "files(id)"
            });
            
            const miscFolderId = miscFolderResponse.result.files?.[0]?.id;
            
            // Build the query to exclude files from misc folder
            let queryToUse = query || `mimeType != 'application/vnd.google-apps.folder' and trashed=false and '${mainFolderId}' in parents`;
            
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
                
                console.log("Files fetched response:", response);
                
                // Filter out files that are in misc folder using their IDs
                const miscFileIds = new Set(miscFiles.map((file: any) => file.id));
                const files = response.result.files
                    .filter((file: any) => !miscFileIds.has(file.id))
                    .map((file: any) => ({
                        ...file,
                        name: file.name.replace(/\.txt$/, '') // Remove .txt extension
                    }));
                
                console.log("Character files fetched:", files);
                return files;
            } else {
                // Just fetch files from main folder if no misc folder exists
                const response = await window.gapi.client.drive.files.list({
                    q: queryToUse,
                    fields: "*",
                    orderBy: "modifiedTime desc", // Sort by last edited time in descending order
                });
                
                console.log("Files fetched response:", response);
                
                const files = response.result.files
                    .map((file: any) => ({
                        ...file,
                        name: file.name.replace(/\.txt$/, '') // Remove .txt extension
                    }));
                
                console.log("Character files fetched:", files);
                return files;
            }
        } catch (error) {
            console.error("Error fetching files:", error);
            throw error;
        }
    });
};
