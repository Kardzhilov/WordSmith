import { storeUserSession } from '../../utils/cookieUtils';
import { setGlobalTokenClient } from "./types";
import logger from '../../utils/logger';

// Function to build the Google OAuth2 authorization URL
const buildAuthUrl = (clientId: string, scopes: string, redirectUri: string) => {
    const baseUrl = 'https://accounts.google.com/o/oauth2/v2/auth';
    const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'token', // Use implicit flow instead of authorization code
        scope: scopes,
        prompt: 'select_account',
        include_granted_scopes: 'true',
        // Add state parameter for mobile compatibility
        state: Math.random().toString(36).substring(2, 15)
    });
    
    return `${baseUrl}?${params.toString()}`;
};

// Function to parse access token from URL fragment (for implicit flow)
const parseTokenFromFragment = (): { access_token?: string; error?: string } => {
    const hash = window.location.hash.substring(1);
    const params = new URLSearchParams(hash);
    
    return {
        access_token: params.get('access_token') || undefined,
        error: params.get('error') || undefined
    };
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
        logger.debug("Loading Google APIs with scopes:", scopes);
        logger.debug("Current URL:", window.location.href);

        // Check if we're handling a redirect from Google OAuth (implicit flow)
        const { access_token, error } = parseTokenFromFragment();
        
        logger.debug("OAuth redirect check:", { 
            hasAccessToken: !!access_token, 
            hasError: !!error,
            fragmentLength: window.location.hash.length
        });

        if (error) {
            logger.error('OAuth error:', error);
            // Clean up URL
            window.history.replaceState({}, document.title, window.location.pathname);
            if (onCancelled) onCancelled();
            return;
        }

        // Load the Google API client library
        const gapiLoadPromise = new Promise<void>((resolve, reject) => {
            if (!window.gapi) {
                logger.error('Google API not available - window.gapi undefined');
                reject(new Error('Google API not available'));
                return;
            }

            window.gapi.load('client', {
                callback: () => {
                    logger.debug('Gapi client loaded');
                    resolve();
                },
                onerror: (error: unknown) => {
                    logger.error('Error loading gapi client:', error);
                    if (onCancelled) onCancelled();
                    reject(new Error('Error loading gapi client'));
                },
                timeout: 10000, // 10 seconds
                ontimeout: () => {
                    logger.error('Timeout loading gapi client');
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
            logger.debug("GAPI client initialized");
        } catch (error) {
            logger.error("Failed to initialize GAPI client:", error);
            if (onCancelled) onCancelled();
            throw error;
        }

        // If we have an access token from the redirect, use it
        if (access_token) {
            logger.debug("Handling OAuth redirect with access token");
            logger.debug("Access token length:", access_token.length);
            
            // Clean up URL first
            window.history.replaceState({}, document.title, window.location.pathname);
            
            try {
                // Store the access token in gapi client
                window.gapi.client.setToken({
                    access_token: access_token
                });
                
                logger.debug("Successfully set access token in gapi client");
                
                // Fetch user info
                logger.debug("Fetching user info from Google API...");
                const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                    headers: {
                        'Authorization': `Bearer ${access_token}`
                    }
                });
                
                logger.debug("User info response status:", userInfoResponse.status);
                
                if (userInfoResponse.ok) {
                    const userInfo = await userInfoResponse.json();
                    logger.debug("Got user info:", { email: userInfo.email, name: userInfo.name });
                    
                    // Store complete session data
                    storeUserSession({
                        access_token: access_token,
                        email: userInfo.email
                    });
                    
                    logger.debug("Stored user session data");
                    
                    // Dispatch an event with the user info
                    const event = new CustomEvent('userProfileLoaded', { 
                        detail: { 
                            email: userInfo.email,
                            name: userInfo.name,
                            picture: userInfo.picture 
                        } 
                    });
                    window.dispatchEvent(event);
                    
                    logger.debug("Dispatched userProfileLoaded event");
                    
                    setIsSignedIn(true);
                    logger.debug("OAuth redirect processing completed successfully");
                    return;
                } else {
                    logger.error("Failed to fetch user info:", userInfoResponse.statusText);
                }
            } catch (error) {
                logger.error("Error handling OAuth redirect:", error);
                if (onCancelled) onCancelled();
                return;
            }
        }

        // For redirect flow, create a token client that redirects to Google
        const tokenClient = {
            requestAccessToken: () => {
                // For redirect flow, redirect to Google using implicit flow
                // Use the current page as redirect URI - this should match your Google Cloud Console config
                const redirectUri = window.location.origin + '/login';
                logger.debug("Building auth URL with redirect URI:", redirectUri);
                logger.debug("Current window.location.origin:", window.location.origin);
                logger.debug("User agent:", navigator.userAgent);
                const authUrl = buildAuthUrl(clientId, scopes, redirectUri);
                logger.debug("Redirecting to Google OAuth:", authUrl);
                window.location.href = authUrl;
            }
        };

        // Store token client globally for token refreshing
        setGlobalTokenClient(tokenClient);

        // Check if we're already signed in
        const token = window.gapi.client.getToken();
        
        if (token && token.access_token) {
            logger.debug("Already have access token");
            
            // Validate the token to make sure it's still good
            try {
                const response = await fetch(`https://www.googleapis.com/oauth2/v1/tokeninfo?access_token=${token.access_token}`);
                
                if (response.ok) {
                    setIsSignedIn(true);
                    
                    // Also fetch user info when using existing token
                    try {
                        const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                            headers: {
                                'Authorization': `Bearer ${token.access_token}`
                            }
                        });
                        
                        if (userInfoResponse.ok) {
                            const userInfo = await userInfoResponse.json();
                            logger.debug("Got user info from existing token:", userInfo);
                            // Dispatch an event with the user info
                            const event = new CustomEvent('userProfileLoaded', { 
                                detail: { 
                                    email: userInfo.email,
                                    name: userInfo.name,
                                    picture: userInfo.picture 
                                } 
                            });
                            window.dispatchEvent(event);
                        }
                    } catch (err) {
                        logger.error("Error fetching user profile from existing token:", err);
                    }
                } else {
                    logger.warn("Token validation failed, requesting new token");
                    // The token is no longer valid, request a new one
                    if (!silentMode) {
                        tokenClient.requestAccessToken();
                    }
                }
            } catch (err) {
                logger.error("Error validating token:", err);
                // Handle the error by requesting a new token
                if (!silentMode) {
                    tokenClient.requestAccessToken();
                }
            }
        } else {
            logger.debug("No existing token found");
            // If not in silent mode, start the auth flow
            if (!silentMode) {
                logger.debug("Starting redirect-based auth flow");
                tokenClient.requestAccessToken();
            }
        }
    } catch (error) {
        logger.error("Error initializing GAPI client:", error);
        if (onCancelled) onCancelled();
        throw error;
    }
};
