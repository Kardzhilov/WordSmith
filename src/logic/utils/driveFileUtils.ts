import { handleApiRequest } from "./apiRequestHandler";
import {
    createFile,
    updateFile,
    deleteFile as driveDeleteFile,
    readFileRaw,
    moveFile,
} from "../../services/driveService";
import logger from '../../utils/logger';

/**
 * Create a new file inside a Drive folder.
 *
 * Delegates to {@link createFile} from the centralized DriveService.
 * The `.txt` extension is appended automatically for backward compatibility.
 */
export const createFileInFolder = async (
    parentFolderId: string,
    fileName: string,
    input: string,
): Promise<string> => {
    return createFile(`${fileName}.txt`, input, parentFolderId);
};

/**
 * Update an existing file's content (and optionally move it).
 *
 * Delegates to {@link updateFile} and {@link moveFile} from the DriveService.
 */
export const updateFileInFolder = async (
    fileId: string,
    fileName: string,
    input: string,
    parentFolderId?: string,
): Promise<void> => {
    // Move first if a new parent was specified
    if (parentFolderId) {
        try {
            await moveFile(fileId, parentFolderId);
        } catch (moveError) {
            logger.warn("Could not move file to new folder:", moveError);
        }
    }

    // Rename
    await handleApiRequest(async () => {
        await window.gapi.client.drive.files.update({
            fileId,
            resource: { name: `${fileName}.txt`, mimeType: "text/plain" },
            fields: "id",
        });
    });

    // Update content
    await updateFile(fileId, input);
};

/**
 * Permanently delete a Drive file.
 */
export const deleteFile = async (fileId: string): Promise<void> => {
    await driveDeleteFile(fileId);
};

/**
 * Read the raw text content of a Drive file.
 */
export const readFileContent = async (fileId: string): Promise<string> => {
    return readFileRaw(fileId);
};

export const fetchDriveSpace = async () => {
    return handleApiRequest(async () => {
        try {
            const response = await window.gapi.client.drive.about.get({
                fields: "storageQuota"
            });
            
            return response.result.storageQuota;
        } catch (error) {
            logger.error("Error fetching drive space:", error);
            throw error;
        }
    });
};

export const loadUserPreferences = async (preferencesFileId: string) => {
    return handleApiRequest(async () => {
        try {
            // Fetch file content
            const fileContentResponse = await window.gapi.client.request({
                path: `/drive/v3/files/${preferencesFileId}`,
                params: {
                    alt: "media",
                },
            });
            
            return JSON.parse(fileContentResponse.body);
        } catch (error) {
            logger.error("Error loading user preferences:", error);
            throw error;
        }
    });
};
