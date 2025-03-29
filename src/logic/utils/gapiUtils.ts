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

        // console.log("File metadata updated:", updateMetadataResponse);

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
        
        // First get the main app folder ID
        const mainFolderResponse = await window.gapi.client.drive.files.list({
            q: `name='WordSmith' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
            fields: "files(id)"
        });
        
        const mainFolderId = mainFolderResponse.result.files?.[0]?.id;
        if (!mainFolderId) {
            console.warn("Main folder not found");
            return [];
        }
        
        // Then get the misc folder ID (to exclude it)
        const miscFolderResponse = await window.gapi.client.drive.files.list({
            q: `name='misc' and mimeType='application/vnd.google-apps.folder' and '${mainFolderId}' in parents and trashed=false`,
            fields: "files(id)"
        });
        
        const miscFolderId = miscFolderResponse.result.files?.[0]?.id;
        
        // Build the query to exclude files from misc folder
        let query = `mimeType != 'application/vnd.google-apps.folder' and trashed=false and '${mainFolderId}' in parents`;
        
        // If misc folder exists, exclude its contents using the correct syntax
        if (miscFolderId) {
            // We can't directly use 'not in parents', we need to use a different approach
            // Instead of fetching files from misc folder separately and filtering in code
            const miscFiles = await fetchFilesFromFolder(miscFolderId);
            
            // Fetch all files from main folder
            const response = await window.gapi.client.drive.files.list({
                q: query,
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
                q: query,
                fields: "*",
                orderBy: "modifiedTime desc", // Sort by last edited time in descending order
            });
            
            console.log("Files fetched response:", response);
            
            const files = response.result.files.map((file: any) => ({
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
            
            // Ensure the words array is properly structured
            if (!characterData.words || !Array.isArray(characterData.words)) {
                console.log("Character had no words array, creating default");
                characterData.words = ["", "", ""];
                characterData.wordsNum = 3;
            } else {
                // Make a fresh copy of the words array to avoid reference issues
                characterData.words = [...characterData.words];
                
                // Ensure the array has at least 3 elements
                while (characterData.words.length < (characterData.wordsNum || 3)) {
                    characterData.words.push("");
                }
            }
            
            console.log("Character words after processing:", characterData.words);
            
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
    if (token && token.access_token) {
        window.gapi.client.setToken(null);
        console.log("User signed out.");
        setIsSignedIn(false);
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

export const loadApis = async (
    apiKey: string, 
    discoveryDoc: string, 
    clientId: string, 
    scopes: string, 
    setIsSignedIn: (isSignedIn: boolean) => void, 
    onCancelled?: () => void
) => {
    try {
        console.log("Loading Google APIs...");

        // Load the Google API client library
        const gapiLoadPromise = new Promise<void>((resolve, reject) => {
            window.gapi.load('client', {
                callback: () => {
                    console.log('Gapi client loaded');
                    resolve();
                },
                onerror: () => {
                    console.error('Error loading gapi client');
                    if (onCancelled) onCancelled();
                    reject(new Error('Error loading gapi client'));
                },
                timeout: 10000, // 10 seconds
                ontimeout: () => {
                    console.error('Timeout loading gapi client');
                    if (onCancelled) onCancelled();
                    reject(new Error('Timeout loading gapi client'));
                }
            });
        });

        await gapiLoadPromise;

        // Initialize the gapi.client with API key and discovery docs
        await window.gapi.client.init({
            apiKey: apiKey,
            discoveryDocs: [discoveryDoc]
        });

        console.log("GAPI client initialized");

        // Load the Google Identity Services script
        if (!document.querySelector('script#google-identity-services')) {
            await new Promise<void>((resolve, reject) => {
                const script = document.createElement('script');
                script.id = 'google-identity-services';
                script.src = 'https://accounts.google.com/gsi/client';
                script.onload = () => resolve();
                script.onerror = () => {
                    console.error('Failed to load Google Identity Services');
                    if (onCancelled) onCancelled();
                    reject(new Error('Failed to load Google Identity Services'));
                };
                document.head.appendChild(script);
            });
        }

        console.log("Google Identity Services loaded");

        // Initialize Google Identity Services OAuth client
        const tokenClient = window.google.accounts.oauth2.initTokenClient({
            client_id: clientId,
            scope: scopes,
            callback: (tokenResponse: any) => {
                console.log("Token response received:", tokenResponse);
                if (tokenResponse.error) {
                    console.error("Error during token request:", tokenResponse.error);
                    setIsSignedIn(false);
                    if (onCancelled) onCancelled();
                } else {
                    // Set access token
                    window.gapi.client.setToken(tokenResponse);
                    console.log("Access token acquired.");
                    setIsSignedIn(true);
                }
            },
            error_callback: (error: any) => {
                console.error("Error during OAuth flow:", error);
                setIsSignedIn(false);
                if (onCancelled) onCancelled();
            }
        });

        // Check if we already have a valid token
        const token = window.gapi.client.getToken();
        if (token && token.access_token) {
            console.log("Using existing token");
            setIsSignedIn(true);
        } else {
            console.log("Requesting new token");
            // Show the OAuth consent screen
            tokenClient.requestAccessToken({
                prompt: 'consent'
            });
        }
    } catch (error) {
        console.error("Error initializing GAPI client:", error);
        if (onCancelled) onCancelled();
    }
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