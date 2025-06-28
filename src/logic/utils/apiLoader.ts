import { storeUserSession } from '../../utils/cookieUtils';
import { triggerAuthError, setGlobalRefreshHandler } from "../../components/common/AuthErrorNotification";
import { setGlobalTokenClient } from "./types";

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
        setGlobalTokenClient(tokenClient);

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
