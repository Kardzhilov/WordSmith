import { Character } from "../../types/Character";
import { triggerAuthError, setGlobalRefreshHandler } from "../../components/common/AuthErrorNotification";
import { storeUserSession, clearAuthData } from '../../utils/cookieUtils';

// Define basic interfaces for Drive API responses
export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
}

export interface DriveFolder {
  id: string;
  name: string;
  mimeType: string;
}

// Store tokenClient globally for token refreshing
let globalTokenClient: any = null;

// Higher-order function to handle API request errors
export const handleApiRequest = async <T>(requestFunction: () => Promise<T>): Promise<T> => {
    try {
        return await requestFunction();
    } catch (error: any) {
        // Check if this is a token error (authorization issue)
        if (error.result && (error.result.error === "invalid_grant" || 
                            error.result.error === "unauthorized_client" ||
                            error.result.error === "interaction_required" ||
                            error.status === 401 || error.status === 403)) {
            console.log("Token expired or authorization error, attempting to refresh...");
            try {
                // If token refresh mechanism is available
                if (globalTokenClient) {
                    // First try silent refresh with prompt=none
                    try {
                        await new Promise<void>((resolve, reject) => {
                            console.log("Attempting silent token refresh...");
                            globalTokenClient.requestAccessToken({
                                prompt: 'none',  // Try silently first
                                callback: (tokenResponse: any) => {
                                    if (tokenResponse.error) {
                                        // Check for interaction_required error
                                        console.warn("Silent refresh failed:", tokenResponse.error);
                                        
                                        if (tokenResponse.error === "interaction_required") {
                                            // This is expected in some cases, we need user interaction
                                            console.log("Interaction required, triggering auth prompt");
                                            reject(new Error('interaction_required'));
                                        } else {
                                            reject(new Error('Silent token refresh failed: ' + tokenResponse.error));
                                        }
                                    } else {
                                        window.gapi.client.setToken(tokenResponse);
                                        console.log("Access token refreshed silently");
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
                    } catch (silentRefreshError: any) {
                        // Check if this was an interaction_required error
                        if (silentRefreshError.message === 'interaction_required') {
                            console.log("Need user interaction for token refresh");
                            
                            // Set up the refresh handler that will refresh the token when called
                            setGlobalRefreshHandler(() => {
                                console.log("Token refresh handler called by user");
                                
                                // Request a new token with interactive mode and account selection
                                globalTokenClient.requestAccessToken({ prompt: 'select_account' });
                                
                                // We should also reload the current page after token refresh
                                setTimeout(() => {
                                    window.location.reload();
                                }, 2000);
                            });
                            
                            // Display a user-friendly message with the refresh dialog
                            triggerAuthError(
                                "Your session has expired. Click 'Refresh Session' to continue without losing your work.", 
                                true // Show dialog
                            );
                        } else {
                            console.error("Failed to refresh token silently:", silentRefreshError);
                            triggerAuthError("Session expired. Please log in again.");
                        }
                        
                        throw new Error("Token refresh failed. User interaction required.");
                    }
                } else {
                    // Token refresh mechanism not available
                    console.error("Token refresh not available. User must log in again.");
                    triggerAuthError("Session expired. Please log in again.");
                    throw new Error("Session expired. Please log in again.");
                }
            } catch (refreshError) {
                console.error("Failed to refresh token:", refreshError);
                // Notification already triggered in inner catch blocks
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

            // console.log("File created with metadata:", createResponse);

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
            await window.gapi.client.drive.files.update({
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
            
            // console.log("Files fetched response:", response);
            
            // Process the file results (e.g., remove .txt extension)
            const files = response.result.files.map((file: DriveFile) => ({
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

export const handleSignoutClick = async (setIsSignedIn: (isSignedIn: boolean) => void) => {
    try {
        console.log("Starting sign out process");
        
        // Get the current token before clearing it
        let tokenToRevoke = null;
        if (window.gapi && window.gapi.client) {
            const token = window.gapi.client.getToken();
            if (token && token.access_token) {
                tokenToRevoke = token.access_token;
                window.gapi.client.setToken(null);
                console.log("GAPI client token cleared");
            }
        }
        
        // Revoke the token to properly sign out from Google
        if (tokenToRevoke) {
            try {
                const response = await fetch(`https://oauth2.googleapis.com/revoke?token=${tokenToRevoke}`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded'
                    }
                });
                if (response.ok) {
                    console.log("Google token revoked successfully");
                } else {
                    console.warn("Token revocation returned non-200 status:", response.status);
                }
            } catch (revokeError) {
                console.warn("Could not revoke token:", revokeError);
            }
        }
        
        // Sign out from auth2 if it exists
        if (window.gapi && window.gapi.auth2) {
            try {
                const authInstance = window.gapi.auth2.getAuthInstance();
                if (authInstance) {
                    console.log("Signing out from auth2");
                    await authInstance.signOut();
                    console.log("Auth2 sign out complete");
                }
            } catch (authError) {
                console.error("Error during auth2 signout:", authError);
            }
        }
        
        // Clear all auth data including cookies and local storage
        clearAuthData();
        
        // Clear the global token client
        globalTokenClient = null;
        
        // Update the sign in state
        setIsSignedIn(false);
        
        console.log("Sign out complete");
    } catch (error) {
        console.error("Error during signout:", error);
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
    onCancelled?: () => void,
    silentMode: boolean = false
) => {
    try {
        console.log("Loading Google APIs with scopes:", scopes);

        // Load the Google API client library
        const gapiLoadPromise = new Promise<void>((resolve, reject) => {
            if (!window.gapi) {
                console.error('Google API not available - window.gapi undefined');
                reject(new Error('Google API not available'));
                return;
            }

            window.gapi.load('client', {
                callback: () => {
                    console.log('Gapi client loaded');
                    resolve();
                },
                onerror: (error: any) => {
                    console.error('Error loading gapi client:', error);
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
        try {
            await window.gapi.client.init({
                apiKey: apiKey,
                discoveryDocs: [discoveryDoc]
            });
            console.log("GAPI client initialized");
        } catch (error) {
            console.error("Failed to initialize GAPI client:", error);
            if (onCancelled) onCancelled();
            throw error;
        }

        // Make sure Google Identity Services is available
        if (!window.google?.accounts?.oauth2) {
            console.error("Google Identity Services not available");
            if (onCancelled) onCancelled();
            throw new Error("Google Identity Services not available");
        }

        // Create Google Identity Services client
        const tokenClient = window.google.accounts.oauth2.initTokenClient({
            client_id: clientId,
            scope: scopes,
            // For silent mode, use 'none' to avoid prompting the user
            // For interactive mode, force account selection to prevent auto-login
            prompt: silentMode ? 'none' : 'select_account',
            callback: (tokenResponse: any) => {
                if (tokenResponse.error !== undefined) {
                    console.error("Error getting token:", tokenResponse);
                    
                    // Handle specific error case for silent mode
                    if (silentMode && tokenResponse.error === "interaction_required") {
                        console.log("Silent token refresh not possible, interaction required");
                        
                        // We don't need to clear cookies or sign out here
                        // Just notify the auth context that initialization failed but session might be recoverable
                        if (onCancelled) {
                            console.log("Triggering callback for interaction required");
                            onCancelled();
                        }
                        
                        // Set up the refresh handler that will refresh the token when called
                        setGlobalRefreshHandler(() => {
                            console.log("Token refresh handler called by user");
                            
                            // Request a new token with interactive mode and account selection
                            tokenClient.requestAccessToken({ prompt: 'select_account' });
                        });
                        
                        // Display a user-friendly message and dialog with one-click renewal
                        triggerAuthError(
                            "Your session has expired. Click 'Refresh Session' to continue without losing your work.", 
                            true // This tells our component to show the dialog instead of snackbar
                        );
                        
                        return;
                    }
                    
                    if (onCancelled) onCancelled();
                    return;
                }
                
                // Store access token
                window.gapi.client.setToken(tokenResponse);
                console.log("User has signed in with token:", tokenResponse);
                
                // Try to get user profile info
                try {
                    // Use the token to fetch user info from Google's userinfo endpoint
                    fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                        headers: {
                            'Authorization': `Bearer ${tokenResponse.access_token}`
                        }
                    })
                    .then(response => response.json())
                    .then(userInfo => {
                        console.log("Got user info:", userInfo);
                        
                        // Store complete session data
                        storeUserSession({
                            ...tokenResponse,
                            email: userInfo.email
                        });
                        
                        // Dispatch an event with the user info
                        const event = new CustomEvent('userProfileLoaded', { 
                            detail: { 
                                email: userInfo.email,
                                name: userInfo.name,
                                picture: userInfo.picture 
                            } 
                        });
                        window.dispatchEvent(event);
                    })
                    .catch(error => {
                        console.error("Error fetching user info:", error);
                    });
                } catch (err) {
                    console.error("Error while trying to fetch user profile:", err);
                }
                
                setIsSignedIn(true);
            }
        });

        // Store token client globally for token refreshing
        globalTokenClient = tokenClient;

        // Check if we're already signed in
        const token = window.gapi.client.getToken();
        
        if (token && token.access_token) {
            console.log("Already have access token");
            
            // Validate the token to make sure it's still good
            try {
                const response = await fetch('https://www.googleapis.com/oauth2/v3/tokeninfo', {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ 
                        access_token: token.access_token 
                    })
                });
                
                if (response.ok) {
                    setIsSignedIn(true);
                    
                    // Also fetch user info when using existing token
                    try {
                        fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                            headers: {
                                'Authorization': `Bearer ${token.access_token}`
                            }
                        })
                        .then(response => response.json())
                        .then(userInfo => {
                            console.log("Got user info from existing token:", userInfo);
                            // Dispatch an event with the user info
                            const event = new CustomEvent('userProfileLoaded', { 
                                detail: { 
                                    email: userInfo.email,
                                    name: userInfo.name,
                                    picture: userInfo.picture 
                                } 
                            });
                            window.dispatchEvent(event);
                        })
                        .catch(error => {
                            console.error("Error fetching user info from existing token:", error);
                        });
                    } catch (err) {
                        console.error("Error fetching user profile from existing token:", err);
                    }
                } else {
                    console.warn("Token validation failed, requesting new token");
                    // The token is no longer valid, request a new one
                    if (silentMode) {
                        tokenClient.requestAccessToken({ prompt: 'none' });
                    } else {
                        tokenClient.requestAccessToken({ prompt: 'select_account' });
                    }
                }
            } catch (err) {
                console.error("Error validating token:", err);
                // Handle the error by requesting a new token
                if (silentMode) {
                    tokenClient.requestAccessToken({ prompt: 'none' });
                } else {
                    tokenClient.requestAccessToken({ prompt: 'select_account' });
                }
            }
        } else {
            console.log("Requesting new token");
            // If silentMode and token refresh mechanism not available
            if (silentMode) {
                console.log("Silent mode enabled, attempting to get token silently with prompt=none");
                tokenClient.requestAccessToken({ prompt: 'none' });
            } else {
                console.log("Interactive mode, will show account selection dialog");
                tokenClient.requestAccessToken({ prompt: 'select_account' });
            }
        }
    } catch (error) {
        console.error("Error initializing GAPI client:", error);
        if (onCancelled) onCancelled();
        throw error;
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
                        console.log(`Using cached folder ID for '${folderName}'`);
                        return cachedFolderId;
                    } else {
                        console.log(`Cached folder ID is invalid or has a different name, fetching again`);
                        // Clear invalid cache
                        localStorage.removeItem(FOLDER_ID_CACHE_KEY);
                    }
                } catch (error) {
                    console.warn(`Cached folder ID is no longer valid, fetching again`, error);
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
                if (now - lockTime < 30000) {
                    console.log('Another request is already creating the folder, waiting...');
                    // Wait 1 second and check if the folder is created
                    await new Promise(resolve => setTimeout(resolve, 1000));
                    return ensureMainFolderExists(folderName);
                } else {
                    console.log('Found stale lock, clearing it');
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
                    console.log(`Found ${folders.length} folders named '${folderName}'`);
                    
                    // If multiple folders exist, we need to determine which one to use
                    if (folders.length > 1) {
                        console.log(`Multiple '${folderName}' folders found, checking contents`);
                        
                        // First, try to find a folder that has a misc subfolder
                        for (const folder of folders) {
                            // Check if this folder has a misc subfolder (which would indicate it's our main folder)
                            const miscResponse = await window.gapi.client.drive.files.list({
                                q: `name='misc' and mimeType='application/vnd.google-apps.folder' and '${folder.id}' in parents and trashed=false`,
                                fields: 'files(id)'
                            });
                            
                            if (miscResponse.result.files && miscResponse.result.files.length > 0) {
                                console.log(`Using folder with misc subfolder: ${folder.id}`);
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
                                console.log(`Using folder with existing files: ${folder.id}`);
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
                        console.log(`Using oldest folder: ${oldestFolderId}`);
                        // Cache this folder ID
                        localStorage.setItem(FOLDER_ID_CACHE_KEY, oldestFolderId);
                        localStorage.removeItem(FOLDER_CREATION_LOCK_KEY);
                        return oldestFolderId;
                    }
                    
                    // If only one folder exists, use it
                    const folderId = folders[0].id;
                    console.log(`Using folder: ${folderId}`);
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
                    
                    console.log(`Folder '${folderName}' created.`);
                    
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
            console.error(`Error ensuring folder '${folderName}' exists:`, error);
            // Clear the lock on error
            localStorage.removeItem(FOLDER_CREATION_LOCK_KEY);
            throw error;
        }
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

// Get folder information by ID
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

// Read content from a file by ID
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