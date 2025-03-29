import { Character } from "../../types/Character";

const createFileInFolder = async (input: string, fileName: string, parentFolderId?: string) => {
    try {
        // Step 1: Ensure the parent folder exists (use provided folder ID or create default)
        const folderId = parentFolderId || await ensureFolderExists("WordSmith");
                
        // Step 2: Create the file metadata
        const createResponse = await window.gapi.client.drive.files.create({
            resource: {
                name: fileName + ".txt",
                parents: [folderId],
                mimeType: "text/plain", // Set appropriate MIME type
            },
            fields: "id", // Only return the file ID
        });

        console.log("File created:", createResponse);
        const fileId = createResponse.result.id;
        
        // Step 3: Upload the file content
        const uploadResponse = await window.gapi.client.request({
            path: `/upload/drive/v3/files/${fileId}`,
            method: "PATCH",
            params: { uploadType: "media" },
            body: input,
        });
        console.log("File content uploaded:", uploadResponse);

        const fileResponse = await window.gapi.client.drive.files.get({
            fileId: createResponse.result.id,
            fields: "id, name, mimeType, size, createdTime, modifiedTime",
        });
        console.log("File metadata:", fileResponse);

        const fileContentResponse = await window.gapi.client.request({
            path: `/drive/v3/files/${createResponse.result.id}`,
            params: {
                alt: "media",
            },
        });
        console.log("File content:", fileContentResponse.body);
        return createResponse.result.id;
    } catch (error) {
        console.error("Error during file operation:", error);
        return -1;
    }
}

const updateFileInFolder = async (input: string, fileName: string, fileId: string, parentFolderId?: string) => {
    try {
        // If parentFolderId is provided, move the file to that folder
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
        const updateMetadataResponse = await window.gapi.client.drive.files.update({
            fileId: fileId,
            resource: {
                name: fileName + ".txt",
                mimeType: "text/plain",
            },
            fields: "id",
        });

        console.log("File metadata updated:", updateMetadataResponse);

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

        console.log("File content updated:", updateContentResponse);
        return updateContentResponse.result.id;
    } catch (error) {
        console.error("Error updating file:", error);
        throw error;
    }
};

const ensureFolderExists = async (folderName: string) => {
    try {
        const response = await window.gapi.client.drive.files.list({
            q: `name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
            fields: "files(id, name)",
        });

        const existingFolder = response.result.files?.[0];
        if (existingFolder) {
            console.log("Folder already exists:", existingFolder);
            return existingFolder.id;
        }

        // Create the folder if it doesn't exist
        const createResponse = await window.gapi.client.drive.files.create({
            resource: {
                name: folderName,
                mimeType: "application/vnd.google-apps.folder",
            },
            fields: "id",
        });

        console.log("Folder created:", createResponse);
        return createResponse.result.id;
    } catch (error) {
        console.error("Error checking or creating folder:", error);
        throw error;
    }
};

const fetchFiles = async () => {
    try {
        console.log("Fetching files...");
        const response = await window.gapi.client.drive.files.list({
            q: "mimeType != 'application/vnd.google-apps.folder' and trashed=false",
            fields: "*",
            orderBy: "modifiedTime desc", // Sort by last edited time in descending order
        });
        console.log("Files fetched response:", response);
        const files = response.result.files.map((file : any) => ({
            ...file,
            name: file.name.replace(/\.txt$/, '') // Remove .txt extension
        }));
        console.log("Files fetched:", files);
        return files; // Return the fetched files
    } catch (error) {
        console.error("Error fetching files:", error);
        throw error;
    }
};

const fetchDriveSpace = async () => {
    try {
        console.log("Fetching drive space...");
        const response = await window.gapi.client.drive.about.get({
            fields: "storageQuota",
        });
        console.log("Drive space fetched response:", response);
        const storageQuota = response.result.storageQuota;

        const usageInDrive = parseInt(storageQuota.usageInDrive, 10);
        const limit = parseInt(storageQuota.limit, 10);

        const usageInGB = (usageInDrive / (1024 * 1024 * 1024)).toFixed(2);
        const limitInGB = (limit / (1024 * 1024 * 1024)).toFixed(2);
        const usageInMB = (usageInDrive / (1024 * 1024)).toFixed(2);
        const limitInMB = (limit / (1024 * 1024)).toFixed(2);

        const percentageUsed = ((usageInDrive / limit) * 100).toFixed(2);
        const percentageFree = (100 - parseFloat(percentageUsed)).toFixed(2);
        const megaBytesLeft = (parseFloat(limitInMB) - parseFloat(usageInMB)).toFixed(2);

        const humanReadableQuota = {
            usageInDrive,
            limit,
            usageInGB,
            limitInGB,
            usageInMB,
            limitInMB,
            megaBytesLeft,
            percentageUsed,
            percentageFree,
        };

        console.log("Human readable storage quota:", humanReadableQuota);
        return humanReadableQuota;
    } catch (error) {
        console.error("Error fetching drive space:", error);
        throw error;
    }
};

const handleFileSelect = async (fileId: string, setCharacter: (character: Character) => void) => {
    try {
        console.log(`Fetching file content for ID: ${fileId}`);
        const fileContentResponse = await window.gapi.client.request({
            path: `/drive/v3/files/${fileId}`,
            params: {
                alt: "media",
            },
        });
        
        console.log("File content received");
        
        try {
            // Parse the JSON safely
            const characterData = JSON.parse(fileContentResponse.body);
            console.log("Character data parsed:", characterData);
            
            // Ensure the character has an ID set
            if (!characterData.id) {
                characterData.id = fileId;
            }
            
            // Send the character data to the caller
            setCharacter(characterData);
        } catch (parseError) {
            console.error("Error parsing character JSON:", parseError);
            console.log("Invalid JSON content:", fileContentResponse.body);
            // Return a default character if we can't parse the JSON
            setCharacter({
                id: fileId,
                name: 'Error Loading Character',
                species: '',
                level: 1,
                xp: 0,
                words: ["", "", ""],
                wordsNum: 3
            } as Character);
        }
    } catch (error) {
        console.error("Error fetching file content:", error);
        // Notify the caller of the error
        setCharacter({
            id: fileId,
            name: 'Error Loading Character',
            species: '',
            level: 1,
            xp: 0,
            words: ["", "", ""],
            wordsNum: 3
        } as Character);
    }
};

const handleSignoutClick = (setIsSignedIn: (isSignedIn: boolean) => void) => {
    const token = window.gapi.client.getToken();
    if (token) {
        window.google.accounts.oauth2.revoke(token.access_token, () => {
            console.log("User signed out.");
            setIsSignedIn(false);
            window.location.reload();
        });
    }
};

const deleteFile = async (fileId: string) => {
    try {
        const response = await window.gapi.client.drive.files.delete({
            fileId: fileId,
        });
        console.log("File deleted:", response);
    } catch (error) {
        console.error("Error deleting file:", error);
        throw error;
    }
};

declare const gapi: any;

export const loadApis = (
    apiKey: string, 
    discoveryDoc: string, 
    CLIENT_ID: string, 
    SCOPES: string, 
    setIsSignedIn: (isSignedIn: boolean) => void
) => {
    gapi.load('client:auth2', () => {
        gapi.client.init({
            apiKey: apiKey,
            discoveryDocs: [discoveryDoc],
        }).then(() => {
            setupTokenClient(CLIENT_ID, SCOPES, setIsSignedIn);
        });
    });
};

const setupTokenClient = async (CLIENT_ID: string, SCOPES: string, setIsSignedIn: (isSignedIn: boolean) => void) => {
    const client = window.google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: SCOPES,
        callback: (tokenResponse: any) => {
            if (tokenResponse.error) {
                console.error("Error during token request:", tokenResponse.error);
                setIsSignedIn(false);
            } else {
                console.log("Access token acquired.");
                setIsSignedIn(true);
            }
        },
    });
    client.requestAccessToken();
    //tokenClient.requestAccessToken({ prompt: isSignedIn ? "" : "consent" });
    return client;
};

// Fetch files from a specific folder
const fetchFilesFromFolder = async (folderId: string) => {
    try {
        console.log(`Fetching files from folder ${folderId}...`);
        const response = await window.gapi.client.drive.files.list({
            q: `'${folderId}' in parents and mimeType != 'application/vnd.google-apps.folder' and trashed=false`,
            fields: "*",
            orderBy: "modifiedTime desc", // Sort by last edited time in descending order
        });
        console.log("Files fetched from folder response:", response);
        const files = response.result.files.map((file : any) => ({
            ...file,
            name: file.name.replace(/\.txt$/, '') // Remove .txt extension
        }));
        console.log("Files fetched from folder:", files);
        return files; // Return the fetched files
    } catch (error) {
        console.error(`Error fetching files from folder ${folderId}:`, error);
        throw error;
    }
};

// Create a misc folder inside the main app folder
const ensureMiscFolderExists = async () => {
    try {
        // First ensure the main app folder exists
        const mainFolderId = await ensureFolderExists("WordSmith");
        
        // Now check if the misc folder exists within the main folder
        const response = await window.gapi.client.drive.files.list({
            q: `name='misc' and mimeType='application/vnd.google-apps.folder' and '${mainFolderId}' in parents and trashed=false`,
            fields: "files(id, name)",
        });

        const existingFolder = response.result.files?.[0];
        if (existingFolder) {
            console.log("Misc folder already exists:", existingFolder);
            return existingFolder.id;
        }

        // Create the misc folder if it doesn't exist
        const createResponse = await window.gapi.client.drive.files.create({
            resource: {
                name: "misc",
                mimeType: "application/vnd.google-apps.folder",
                parents: [mainFolderId]
            },
            fields: "id",
        });

        console.log("Misc folder created:", createResponse);
        return createResponse.result.id;
    } catch (error) {
        console.error("Error checking or creating misc folder:", error);
        throw error;
    }
};

export { 
    createFileInFolder, 
    updateFileInFolder, 
    fetchFiles, 
    fetchFilesFromFolder,
    fetchDriveSpace, 
    handleFileSelect, 
    handleSignoutClick, 
    deleteFile,
    ensureMiscFolderExists 
};