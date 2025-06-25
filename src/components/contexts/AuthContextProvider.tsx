import React, { createContext, useState, ReactNode, useEffect, useRef } from 'react';
import { 
    getCookie, 
    setCookie, 
    removeCookie, 
    checkSessionValidity, 
    clearAuthData, 
    AUTH_COOKIE,
    USER_EMAIL_COOKIE
} from '../../utils/cookieUtils';
import { loadApis, handleSignoutClick } from '../../logic/utils/gapiUtils';
import { triggerAuthError } from '../common/AuthErrorNotification';

interface AuthContextProps {
    isSignedIn: boolean;
    setIsSignedIn: React.Dispatch<React.SetStateAction<boolean>>;
    userEmail: string | null;
    setUserEmail: React.Dispatch<React.SetStateAction<string | null>>;
    getCurrentUserEmail: () => string | null;
    refreshUserEmail: () => Promise<string | null>;
    signOut: () => void;
    isGapiReady: boolean;
}

export const AuthContext = createContext<AuthContextProps>({
    isSignedIn: false,
    setIsSignedIn: () => null,
    userEmail: null,
    setUserEmail: () => null,
    getCurrentUserEmail: () => null,
    refreshUserEmail: async () => null,
    signOut: () => null,
    isGapiReady: false,
});

interface AuthContextProviderProps {
    children: ReactNode;
}

type UserProfile = {
    email: string;
    name: string;
    picture: string;
}

// Constants for Google API
const API_KEY = import.meta.env.VITE_GOOGLE_API_KEY as string;
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string;
const DISCOVERY_DOC = 'https://www.googleapis.com/discovery/v1/apis/drive/v3/rest';
const SCOPES = 'https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email';

export const AuthContextProvider: React.FC<AuthContextProviderProps> = ({ children }) => {
    const [isSignedIn, setIsSignedIn] = useState<boolean>(false);
    const [userEmail, setUserEmail] = useState<string | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [isInitializing, setIsInitializing] = useState<boolean>(true);
    const [isGapiReady, setIsGapiReady] = useState<boolean>(false);
    const apiInitialized = useRef<boolean>(false);
    
    // Initialize Google API
    const initializeGoogleApi = async (silentMode: boolean = false) => {
        if (apiInitialized.current) {
            console.log('Google API already initialized, skipping');
            return;
        }

        // Set the flag to prevent multiple initializations
        apiInitialized.current = true;
        console.log('Starting Google API initialization');
        
        try {
            // Wait for both APIs to be available
            await Promise.all([
                new Promise<void>((resolve) => {
                    if (window.gapi) resolve();
                    else {
                        const checkGapi = setInterval(() => {
                            if (window.gapi) {
                                clearInterval(checkGapi);
                                resolve();
                            }
                        }, 100);
                    }
                }),
                new Promise<void>((resolve) => {
                    if (window.google) resolve();
                    else {
                        const checkGoogle = setInterval(() => {
                            if (window.google) {
                                clearInterval(checkGoogle);
                                resolve();
                            }
                        }, 100);
                    }
                })
            ]);

            // Initialize the API
            await loadApis(
                API_KEY, 
                DISCOVERY_DOC, 
                CLIENT_ID, 
                SCOPES, 
                (apiSignedIn) => {
                    console.log(`API initialization complete, signed in: ${apiSignedIn}`);
                    setIsGapiReady(true);
                    
                    if (apiSignedIn) {
                        setIsSignedIn(true);
                    } else if (silentMode) {
                        // For silent mode, we don't need to clear cookies if refresh failed
                        // Just set isInitializing to false so the UI is responsive
                        console.log('Silent authentication failed, but keeping session data for interactive refresh');
                    }
                    
                    setIsInitializing(false);
                }, 
                () => {
                    // Auth cancelled or failed
                    console.log('Auth cancelled or failed');
                    apiInitialized.current = false; // Reset to allow retry
                    setIsGapiReady(false);
                    
                    if (silentMode) {
                        // When silent auth fails, we don't automatically sign out anymore
                        // This keeps the session info for a chance to renew via user interaction
                        console.log('Silent authentication cancelled, keeping session data for interactive refresh');
                        
                        // We'll still update the state to reflect we're not signed in
                        // But we won't clear cookies or other session data
                        setIsSignedIn(false);
                    }
                    
                    setIsInitializing(false);
                },
                silentMode
            );
        } catch (error) {
            console.error('Error initializing Google API:', error);
            apiInitialized.current = false; // Reset to allow retry
            setIsGapiReady(false);
            setIsInitializing(false);
            
            if (silentMode) {
                console.log('Silent authentication error, clearing cookies');
                signOut();
            }
        }
    };

    // Check for existing auth cookies on load and initialize Google API if needed
    useEffect(() => {
        const sessionStatus = checkSessionValidity();
        
        if (sessionStatus.valid && sessionStatus.email) {
            console.log('Found valid session, restoring');
            setUserEmail(sessionStatus.email);
            
            // Set the token in gapi client if already loaded
            if (window.gapi?.client && sessionStatus.accessToken) {
                try {
                    window.gapi.client.setToken({ access_token: sessionStatus.accessToken });
                } catch (error) {
                    console.error('Error setting token:', error);
                }
            }
            
            // Initialize Google API in silent mode (no UI)
            initializeGoogleApi(true);
        } else if (sessionStatus.expired) {
            console.log('Session expired, handling gracefully');
            
            // Keep the email in UI state so it feels more continuous to the user
            if (sessionStatus.email) {
                setUserEmail(sessionStatus.email);
            }
            
            // Try silent refresh first, may fail with interaction_required
            initializeGoogleApi(true);
            
            // Show a session refresh notification with a delay
            // We delay to let the API initialization attempt complete first
            if (!window.location.pathname.includes('/login')) {
                setTimeout(() => {
                    triggerAuthError("Your session has expired. Please click 'Login' to continue.");
                }, 2000);
            }
        } else {
            setIsInitializing(false);
        }
    }, []);

    // Update cookies when auth state changes
    useEffect(() => {
        if (!isInitializing) {
            if (isSignedIn) {
                setCookie(AUTH_COOKIE, 'true', { days: 30 });
                if (userEmail) {
                    setCookie(USER_EMAIL_COOKIE, userEmail, { days: 30 });
                }
            } else {
                removeCookie(AUTH_COOKIE);
                removeCookie(USER_EMAIL_COOKIE);
            }
        }
    }, [isSignedIn, userEmail, isInitializing]);

    // Function to directly get the current user email
    const getCurrentUserEmail = (): string | null => {
        if (userEmail) {
            return userEmail;
        }

        if (userProfile?.email) {
            return userProfile.email;
        }

        // Check cookie as fallback
        const emailCookie = getCookie(USER_EMAIL_COOKIE);
        if (emailCookie) {
            setUserEmail(emailCookie);
            return emailCookie;
        }

        // Try to get from token directly if we have a token with direct API access
        if (isGapiReady && window.gapi?.client?.getToken()?.access_token) {
            return null; // We'll handle this via refreshUserEmail which makes an API call
        }

        return null;
    };

    // Function to forcefully get or refresh the user email
    const refreshUserEmail = async (): Promise<string | null> => {
        try {
            if (!isSignedIn || !isGapiReady) {
                console.log('Not signed in or API not ready, cannot refresh email');
                return null;
            }

            console.log('Attempting to refresh user email...');

            // Try direct fetch first
            const directEmail = getCurrentUserEmail();
            if (directEmail) {
                console.log('Got email directly:', directEmail);
                setUserEmail(directEmail);
                setCookie(USER_EMAIL_COOKIE, directEmail, { days: 30 });
                return directEmail;
            }

            // Try to get user info directly from Google's userinfo endpoint
            const token = window.gapi?.client?.getToken();
            if (token?.access_token) {
                try {
                    console.log('Fetching user profile from Google API...');
                    const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                        headers: {
                            'Authorization': `Bearer ${token.access_token}`
                        }
                    });
                    
                    if (response.ok) {
                        const userInfo = await response.json();
                        console.log('Got user info from API:', userInfo);
                        
                        if (userInfo.email) {
                            setUserEmail(userInfo.email);
                            setCookie(USER_EMAIL_COOKIE, userInfo.email, { days: 30 });
                            setUserProfile({
                                email: userInfo.email,
                                name: userInfo.name || '',
                                picture: userInfo.picture || ''
                            });
                            return userInfo.email;
                        }
                    } else {
                        console.error('Error fetching user info, status:', response.status);
                    }
                } catch (error) {
                    console.error('Error fetching user profile:', error);
                }
            }

            // Try to use global token client for a new token
            if (window.google?.accounts?.oauth2) {
                console.log('Using token client to refresh auth...');
                
                // Request a new token with profile scope
                return new Promise<string | null>((resolve) => {
                    const tokenClient = window.google.accounts.oauth2.initTokenClient({
                        client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
                        scope: 'https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/drive',
                        callback: async (response: any) => {
                            if (response.error) {
                                console.error('Error refreshing token:', response.error);
                                resolve(null);
                                return;
                            }

                            // Store the token in gapi client
                            window.gapi.client.setToken(response);
                            
                            // Try to get user info with the new token
                            try {
                                const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                                    headers: {
                                        'Authorization': `Bearer ${response.access_token}`
                                    }
                                });
                                
                                if (userInfoResponse.ok) {
                                    const userInfo = await userInfoResponse.json();
                                    console.log('Got user info after token refresh:', userInfo);
                                    
                                    if (userInfo.email) {
                                        setUserEmail(userInfo.email);
                                        setCookie(USER_EMAIL_COOKIE, userInfo.email, { days: 30 });
                                        setUserProfile({
                                            email: userInfo.email,
                                            name: userInfo.name || '',
                                            picture: userInfo.picture || ''
                                        });
                                        resolve(userInfo.email);
                                        return;
                                    }
                                }
                            } catch (error) {
                                console.error('Error fetching user info after token refresh:', error);
                            }
                            
                            resolve(null);
                        }
                    });

                    tokenClient.requestAccessToken({ prompt: '' });
                });
            }

            console.error('Cannot refresh email - API not available');
            return null;
        } catch (err) {
            console.error('Error refreshing user email:', err);
            return null;
        }
    };

    // Sign out function
    const signOut = async () => {
        try {
            // Use the improved signout that revokes tokens
            await handleSignoutClick(setIsSignedIn);
            
            // Clear state
            setUserEmail(null);
            setUserProfile(null);
            
            // Allow re-initialization of the API
            apiInitialized.current = false;
        } catch (error) {
            console.error('Error during signout:', error);
            // Fallback: clear local state even if remote signout fails
            setIsSignedIn(false);
            setUserEmail(null);
            setUserProfile(null);
            clearAuthData();
            apiInitialized.current = false;
        }
    };

    // Listen for the userProfileLoaded event
    useEffect(() => {
        const handleUserProfileLoaded = (event: CustomEvent) => {
            console.log('User profile loaded event received:', event.detail);
            if (event.detail && event.detail.email) {
                setUserEmail(event.detail.email);
                setCookie(USER_EMAIL_COOKIE, event.detail.email, { days: 30 });
                setUserProfile(event.detail);
            }
        };

        window.addEventListener('userProfileLoaded', handleUserProfileLoaded as EventListener);
        
        return () => {
            window.removeEventListener('userProfileLoaded', handleUserProfileLoaded as EventListener);
        };
    }, []);

    // When sign-in state changes
    useEffect(() => {
        if (isSignedIn && !isInitializing) {
            // If we're signed in but don't have an email yet, try to refresh it
            if (!userEmail) {
                const timer = setTimeout(() => {
                    refreshUserEmail().catch(err => {
                        console.error('Error in auto-refresh of email:', err);
                    });
                }, 1000);
                
                return () => clearTimeout(timer);
            }
        } else if (!isSignedIn && !isInitializing) {
            // Clear user data when signed out
            setUserEmail(null);
            setUserProfile(null);
        }
    }, [isSignedIn, userEmail, isInitializing]);

    return (
        <AuthContext.Provider value={{ 
            isSignedIn, 
            setIsSignedIn, 
            userEmail, 
            setUserEmail,
            getCurrentUserEmail,
            refreshUserEmail,
            signOut,
            isGapiReady
        }}>
            {children}
        </AuthContext.Provider>
    );
};