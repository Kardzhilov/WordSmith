import { handleApiRequest } from "./apiRequestHandler";

export const createFileInFolder = async (
    parentFolderId: string,
    fileName: string,
    input: string
) => {
    return handleApiRequest(async () => {
        try {
            // Create empty file with metadata
            const createResponse = await window.gapi.client.drive.files.create({
                resource: {
                    name: fileName + ".txt",
                    mimeType: "text/plain",
                    parents: parentFolderId ? [parentFolderId] : [],
                },
                fields: "id",
            });

            const fileId = createResponse.result.id;

            // Upload the content to the newly created file
            await window.gapi.client.request({
                path: `/upload/drive/v3/files/${fileId}`,
                method: 'PATCH',
                params: {
                    uploadType: 'media',
                },
                headers: {
                    'Content-Type': 'text/plain',
                },
                body: input,
            });

            return fileId;
        } catch (error) {
            console.error("Error creating file:", error);
            throw error;
        }
    });
};

export const updateFileInFolder = async (
    fileId: string,
    fileName: string,
    input: string,
    parentFolderId?: string
) => {
    return handleApiRequest(async () => {
        try {
            // If parent folder ID is provided, move the file to that folder
            if (parentFolderId) {
                try {
                    // Get current parents
                    const fileMetadata = await window.gapi.client.drive.files.get({
                        fileId: fileId,
                        fields: 'parents'
                    });
                    
                    const parents = fileMetadata.result.parents;
                    
                    // Remove old parents and add new parent (only if it's different)
                    if (!parents.includes(parentFolderId)) {
                        await window.gapi.client.drive.files.update({
                            fileId: fileId,
                            addParents: parentFolderId,
                            removeParents: parents.join(','),
                            fields: 'id, parents'
                        });
                        console.log("File moved to new folder:", parentFolderId);
                    }
                } catch (moveError) {
                    console.warn("Could not move file to new folder:", moveError);
                    // Continue with update even if move fails
                }
            }
            
            // Update the existing file metadata (e.g., title)
            await window.gapi.client.drive.files.update({
                fileId: fileId,
                resource: {
                    name: fileName + ".txt",
                    mimeType: "text/plain",
                },
                fields: "id",
            });

            // Update the existing file content
            const updateContentResponse = await window.gapi.client.request({
                path: `/upload/drive/v3/files/${fileId}`,
                method: 'PATCH',
                params: {
                    uploadType: 'media',
                },
                headers: {
                    'Content-Type': 'text/plain',
                },
                body: input,
            });
            
            return updateContentResponse;
        } catch (error) {
            console.error("Error updating file:", error);
            throw error;
        }
    });
};

export const deleteFile = async (fileId: string) => {
    return handleApiRequest(async () => {
        try {
            const response = await window.gapi.client.drive.files.delete({
                fileId: fileId,
            });
            console.log("File deleted:", response);
        } catch (error) {
            console.error("Error deleting file:", error);
            throw error;
        }
    });
};

export const readFileContent = async (fileId: string): Promise<string> => {
    return handleApiRequest(async () => {
        try {
            const response = await window.gapi.client.drive.files.get({
                fileId: fileId,
                alt: 'media',
            });
            
            return response.body || '';
        } catch (error) {
            console.error("Error reading file content:", error);
            throw error;
        }
    });
};

export const fetchDriveSpace = async () => {
    return handleApiRequest(async () => {
        try {
            const response = await window.gapi.client.drive.about.get({
                fields: "storageQuota"
            });
            
            return response.result.storageQuota;
        } catch (error) {
            console.error("Error fetching drive space:", error);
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
            console.error("Error loading user preferences:", error);
            throw error;
        }
    });
};
