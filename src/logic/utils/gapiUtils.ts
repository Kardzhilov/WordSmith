import { Character } from "../../types/Character";
import { triggerAuthError } from "../../components/common/AuthErrorNotification";

// Store tokenClient globally for token refreshing
let globalTokenClient: any = null;

// Create a wrapper function to handle token refreshing
const handleApiRequest = async (requestFunction: () => Promise<any>) => {
    try {
        // First attempt to execute the request
        return await requestFunction();
    } catch (error: any) {
        // Check if the error is a 401 UNAUTHENTICATED error
        if (error.status === 401) {
            console.log("Token expired, attempting to refresh...");
            try {
                // If token refresh mechanism is available
                if (globalTokenClient) {
                    // Refresh token without prompting
                    await new Promise<void>((resolve, reject) => {
                        globalTokenClient.requestAccessToken({
                            prompt: '',  // No UI prompt
                            callback: (tokenResponse: any) => {
                                if (tokenResponse.error) {
                                    reject(new Error('Token refresh failed'));
                                } else {
                                    window.gapi.client.setToken(tokenResponse);
                                    console.log("Access token refreshed");
                                    resolve();
                                }
                            }
                        });
                    });
                    
                    // Retry the original request with new token
                    console.log("Retrying operation with new token...");
                    try {
                        return await requestFunction();
                    } catch (retryError) {
                        console.error("Failed retry with new token:", retryError);
                        throw retryError;
                    }
                } else {
                    // Token refresh mechanism not available
                    console.error("Token refresh not available. User must log in again.");
                    triggerAuthError(); // Trigger the auth error notification
                    throw new Error("Session expired. Please log in again.");
                }
            } catch (refreshError) {
                console.error("Failed to refresh token:", refreshError);
                triggerAuthError(); // Trigger the auth error notification
                throw new Error("Authentication error. Please log in again.");
            }
        }
        // If not a token error, rethrow the original error
        throw error;
    }
};

export const createFileInFolder = async (
    parentFolderId: string,
    fileName: string,
    input: string
) => {
    return handleApiRequest(async () => {
        try {
            // Create the metadata for the file
            const fileMetadata = {
                name: fileName + ".txt",
                mimeType: "text/plain",
                parents: [parentFolderId]
            };

            // Create a new file within the folder
            const createResponse = await window.gapi.client.drive.files.create({
                resource: fileMetadata,
                fields: "id",
            });

            const fileId = createResponse.result.id;

            // console.log("File created with metadata:", createResponse);

            // Upload the content to the newly created file
            const uploadResponse = await window.gapi.client.request({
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

            // console.log("File content uploaded:", uploadResponse);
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
            
            // console.log("File content updated:", updateContentResponse);
            return updateContentResponse;
        } catch (error) {
            console.error("Error updating file:", error);
            throw error;
        }
    });
};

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

// Add wrapper to existing function
export const ensureMiscFolderExists = async (mainFolderId: string) => {
    return handleApiRequest(async () => {
        try {
            const response = await window.gapi.client.drive.files.list({
                q: `name='misc' and mimeType='application/vnd.google-apps.folder' and '${mainFolderId}' in parents and trashed=false`,
                fields: "files(id, name)",
            });
            
            const existingFolder = response.result.files?.[0];
            if (existingFolder) {
                // console.log("Misc folder already exists:", existingFolder);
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
            
            // console.log("Misc folder created:", createResponse);
            return createResponse.result.id;
        } catch (error) {
            console.error("Error checking or creating misc folder:", error);
            throw error;
        }
    });
};

// Add wrapper to existing function
export const fetchFilesFromFolder = async (folderId: string, query?: string) => {
    return handleApiRequest(async () => {
        try {
            const queryToUse = query || "mimeType != 'application/vnd.google-apps.folder' and trashed=false";
            const finalQuery = `${queryToUse} and '${folderId}' in parents`;
            
            const response = await window.gapi.client.drive.files.list({
                q: finalQuery,
                fields: "*",
                orderBy: "modifiedTime desc", // Sort by last edited time in descending order
            });
            
            // console.log("Files fetched response:", response);
            
            // Process the file results (e.g., remove .txt extension)
            const files = response.result.files.map((file: any) => ({
                ...file,
                name: file.name.replace(/\.txt$/, '') // Remove .txt extension
            }));
            
            // console.log("Files fetched:", files);
            return files;
        } catch (error) {
            console.error("Error fetching files from folder:", error);
            throw error;
        }
    });
};

// Add wrapper to existing function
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

// Add wrapper to existing function
export const loadCharacterFromFile = async (fileId: string, setCharacter: (character: Character) => void) => {
    return handleApiRequest(async () => {
        try {
            // Fetch file content
            const fileContentResponse = await window.gapi.client.request({
                path: `/drive/v3/files/${fileId}`,
                params: {
                    alt: "media",
                },
            });
            
            // Parse the JSON
            try {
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
                }
                
                // Make a fresh copy of the words array to avoid reference issues
                characterData.words = [...characterData.words];
                
                // Ensure the array has at least 3 elements
                while (characterData.words.length < (characterData.wordsNum || 3)) {
                    characterData.words.push("");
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
    });
};

// Add the missing handleFileSelect function that was being imported
export const handleFileSelect = async (fileId: string, setCharacter: (character: Character) => void) => {
    return loadCharacterFromFile(fileId, setCharacter);
};

export const handleSignoutClick = (setIsSignedIn: (isSignedIn: boolean) => void) => {
    const token = window.gapi.client.getToken()
    if (token && token.access_token) {
        window.gapi.client.setToken(null);
        console.log("User signed out.");
        setIsSignedIn(false);
        // Reset global token client
        globalTokenClient = null;
    }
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
            discoveryDocs: [discoveryDoc],
        });

        console.log("GAPI client initialized");

        // Create Google Identity Services client
        const tokenClient = window.google.accounts.oauth2.initTokenClient({
            client_id: clientId,
            scope: scopes,
            prompt: '',
            callback: (tokenResponse: any) => {
                // Store access token
                window.gapi.client.setToken(tokenResponse);
                console.log("User has signed in");
                setIsSignedIn(true);
            }
        });

        // Store token client globally for token refreshing
        globalTokenClient = tokenClient;

        // Check if we're already signed in
        const token = window.gapi.client.getToken();
        
        if (token && token.access_token) {
            console.log("Already have access token");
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

// Add helper function for preferences loading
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

// Helper function to ensure the main WordSmith folder exists
export const ensureMainFolderExists = async () => {
    return handleApiRequest(async () => {
        return await ensureFolderExists("WordSmith");
    });
};

// Add a helper function for testing token expiration
export const forceTokenExpiration = () => {
    if (window.gapi && window.gapi.client) {
        const currentToken = window.gapi.client.getToken();
        if (currentToken) {
            console.log("Forcing token expiration for testing");
            // Clear the token to simulate expiration
            window.gapi.client.setToken(null);
            return true;
        }
    }
    console.log("Could not force token expiration - no active token found");
    return false;
};