import React, { createContext, useState, ReactNode, useEffect, useRef, useCallback } from 'react';
import {
    getStoredTokens,
    hasValidSession,
    clearTokens,
    isTokenExpired,
    getRefreshToken,
    updateAccessToken,
    getUserEmail,
    storeUserEmail,
    clearUserEmail
} from '../../logic/utils/tokenStorage';
import { 
    refreshAccessToken as refreshTokenApi, 
    revokeToken 
} from '../../logic/utils/pkceUtils';
import logger from '../../utils/logger';
import { TOKEN_REFRESH_CHECK_INTERVAL_MS, TOKEN_REFRESH_BUFFER_S, TOKEN_EXPIRY_BUFFER_S, EMAIL_REFRESH_DELAY_MS } from '../../config/constants';

interface AuthContextProps {
    isSignedIn: boolean;
    setIsSignedIn: React.Dispatch<React.SetStateAction<boolean>>;
    userEmail: string | null;
    setUserEmail: React.Dispatch<React.SetStateAction<string | null>>;
    getCurrentUserEmail: () => string | null;
    refreshUserEmail: () => Promise<string | null>;
    signOut: () => Promise<void>;
    getValidAccessToken: () => Promise<string | null>;
    refreshSession: () => Promise<void>;
    isGapiReady: boolean;
}

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext<AuthContextProps>({
    isSignedIn: false,
    setIsSignedIn: () => null,
    userEmail: null,
    setUserEmail: () => null,
    getCurrentUserEmail: () => null,
    refreshUserEmail: async () => null,
    signOut: async () => {},
    getValidAccessToken: async () => null,
    refreshSession: async () => {},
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

export const AuthContextProvider: React.FC<AuthContextProviderProps> = ({ children }) => {
    const [isSignedIn, setIsSignedIn] = useState<boolean>(false);
    const [userEmail, setUserEmail] = useState<string | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [isInitializing, setIsInitializing] = useState<boolean>(true);
    const [isGapiReady, setIsGapiReady] = useState<boolean>(false);
    const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
    const apiInitialized = useRef<boolean>(false);
    
    // Initialize Google API with PKCE tokens
    const initializeGoogleApi = async () => {
        if (apiInitialized.current) {
            logger.debug('[Auth] Google API already initialized');
            return;
        }

        logger.debug('[Auth] Initializing Google API...');
        
        try {
            // Wait for gapi to be available
            await new Promise<void>((resolve) => {
                if (window.gapi) resolve();
                else {
                    const checkGapi = setInterval(() => {
                        if (window.gapi) {
                            clearInterval(checkGapi);
                            resolve();
                        }
                    }, 100);
                }
            });

            logger.debug('[Auth] Loading gapi.client...');
            
            // Load the client library FIRST
            await new Promise<void>((resolve, reject) => {
                window.gapi.load('client', {
                    callback: () => {
                        logger.debug('[Auth] gapi.client loaded');
                        resolve();
                    },
                    onerror: () => {
                        logger.error('[Auth] Failed to load gapi.client');
                        reject(new Error('Failed to load gapi.client'));
                    },
                    timeout: 10000,
                    ontimeout: () => {
                        logger.error('[Auth] Timeout loading gapi.client');
                        reject(new Error('Timeout loading gapi.client'));
                    }
                });
            });

            logger.debug('[Auth] Initializing gapi.client...');
            
            // Now initialize the gapi client
            await window.gapi.client.init({
                apiKey: API_KEY,
                discoveryDocs: [DISCOVERY_DOC]
            });

            // Set access token if available
            const tokens = getStoredTokens();
            if (tokens && tokens.accessToken) {
                window.gapi.client.setToken({
                    access_token: tokens.accessToken
                });
                logger.debug('[Auth] Token set in gapi client');
            }

            // Only set flag after successful initialization
            apiInitialized.current = true;
            setIsGapiReady(true);
            logger.debug('[Auth] Google API initialized successfully');
        } catch (error) {
            logger.error('[Auth] Error initializing Google API:', error);
            apiInitialized.current = false;
            setIsGapiReady(false);
        }
    };

    // Check for existing session on mount
    useEffect(() => {
        const initializeSession = async () => {
            logger.debug('[Auth] Checking for existing session...');
            
            if (hasValidSession()) {
                logger.debug('[Auth] Found valid session');
                setIsSignedIn(true);
                const email = getUserEmail();
                if (email) {
                    setUserEmail(email);
                }
                
                // Initialize Google API
                await initializeGoogleApi();
                
                // Refresh token if expired or expiring soon
                if (isTokenExpired(TOKEN_EXPIRY_BUFFER_S)) {
                    logger.debug('[Auth] Token expired or expiring soon, refreshing...');
                    try {
                        await refreshSession();
                    } catch (error) {
                        logger.error('[Auth] Failed to refresh on init:', error);
                    }
                }
            } else {
                logger.debug('[Auth] No valid session found');
                setIsSignedIn(false);
                setUserEmail(null);
            }
            
            setIsInitializing(false);
        };

        initializeSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Mount-only initialization; refreshSession is defined later and adding it would create re-initialization loops
    }, []);

    // Auto-refresh timer (check every minute, refresh 5 minutes before expiry)
    useEffect(() => {
        if (!isSignedIn) return;

        const checkInterval = setInterval(async () => {
            if (isTokenExpired(TOKEN_REFRESH_BUFFER_S)) {
                logger.debug('[Auth] Token expiring soon, auto-refreshing...');
                try {
                    await refreshSession();
                } catch (error) {
                    logger.error('[Auth] Auto-refresh failed:', error);
                }
            }
        }, TOKEN_REFRESH_CHECK_INTERVAL_MS);

        return () => clearInterval(checkInterval);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refreshSession changes when isRefreshing toggles; adding it would restart the interval on every refresh cycle
    }, [isSignedIn]);

    /**
     * Refresh access token using refresh token
     */
    const refreshSession = useCallback(async () => {
        if (isRefreshing) {
            logger.debug('[Auth] Refresh already in progress, skipping');
            return;
        }

        setIsRefreshing(true);
        try {
            const refreshToken = getRefreshToken();
            
            if (!refreshToken) {
                throw new Error('No refresh token available');
            }

            logger.debug('[Auth] Refreshing access token...');
            
            const tokenData = await refreshTokenApi(
                CLIENT_ID,
                import.meta.env.VITE_GOOGLE_CLIENT_SECRET,
                refreshToken
            );

            updateAccessToken(
                tokenData.access_token,
                tokenData.expires_in,
                tokenData.refresh_token // May be undefined (Google keeps old one)
            );

            // Update gapi client with new token
            if (window.gapi?.client) {
                window.gapi.client.setToken({
                    access_token: tokenData.access_token
                });
            }

            logger.debug('[Auth] Access token refreshed successfully');
        } catch (error) {
            logger.error('[Auth] Failed to refresh token:', error);
            // Token refresh failed - sign out user
            await signOut();
            throw error;
        } finally {
            setIsRefreshing(false);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- signOut is defined later in the component; adding it causes a TDZ reference error
    }, [isRefreshing]);

    /**
     * Get valid access token (refresh if needed)
     */
    const getValidAccessToken = useCallback(async (): Promise<string | null> => {
        const tokens = getStoredTokens();
        
        if (!tokens) {
            logger.debug('[Auth] No tokens available');
            return null;
        }

        // If expired or expiring soon, refresh
        if (isTokenExpired(TOKEN_EXPIRY_BUFFER_S)) { // 1 minute buffer
            logger.debug('[Auth] Token expired, refreshing...');
            try {
                await refreshSession();
                const refreshedTokens = getStoredTokens();
                return refreshedTokens?.accessToken || null;
            } catch (error) {
                logger.error('[Auth] Token refresh failed:', error);
                return null;
            }
        }

        return tokens.accessToken;
    }, [refreshSession]);

    // Function to directly get the current user email
    const getCurrentUserEmail = (): string | null => {
        if (userEmail) {
            return userEmail;
        }

        if (userProfile?.email) {
            return userProfile.email;
        }

        // Check localStorage
        const storedEmail = getUserEmail();
        if (storedEmail) {
            setUserEmail(storedEmail);
            return storedEmail;
        }

        return null;
    };

    // Function to forcefully get or refresh the user email
    const refreshUserEmail = async (): Promise<string | null> => {
        try {
            if (!isSignedIn) {
                logger.debug('[Auth] Not signed in, cannot refresh email');
                return null;
            }

            logger.debug('[Auth] Attempting to refresh user email...');

            // Try direct fetch first
            const directEmail = getCurrentUserEmail();
            if (directEmail) {
                logger.debug('[Auth] Got email from storage:', directEmail);
                return directEmail;
            }

            // Get valid access token
            const accessToken = await getValidAccessToken();
            if (!accessToken) {
                logger.error('[Auth] No access token available');
                return null;
            }

            // Fetch user info from Google API
            logger.debug('[Auth] Fetching user profile from Google API...');
            const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: {
                    'Authorization': `Bearer ${accessToken}`
                }
            });
            
            if (response.ok) {
                const userInfo = await response.json();
                logger.debug('[Auth] Got user info from API:', userInfo);
                
                if (userInfo.email) {
                    setUserEmail(userInfo.email);
                    storeUserEmail(userInfo.email);
                    setUserProfile({
                        email: userInfo.email,
                        name: userInfo.name || '',
                        picture: userInfo.picture || ''
                    });
                    return userInfo.email;
                }
            } else {
                logger.error('[Auth] Error fetching user info, status:', response.status);
            }

            return null;
        } catch (err) {
            logger.error('[Auth] Error refreshing user email:', err);
            return null;
        }
    };

    // Sign out function
    const signOut = useCallback(async () => {
        try {
            logger.debug('[Auth] Signing out...');
            
            // Try to revoke tokens with Google
            const tokens = getStoredTokens();
            if (tokens?.refreshToken) {
                try {
                    await revokeToken(tokens.refreshToken);
                    logger.debug('[Auth] Tokens revoked with Google');
                } catch (error) {
                    logger.error('[Auth] Error revoking tokens:', error);
                }
            }
        } catch (error) {
            logger.error('[Auth] Error during signout:', error);
        } finally {
            // Clear localStorage
            clearTokens();
            clearUserEmail();
            
            // Clear state
            setIsSignedIn(false);
            setUserEmail(null);
            setUserProfile(null);
            
            // Clear gapi token
            if (window.gapi?.client) {
                window.gapi.client.setToken(null);
            }
            
            // Allow re-initialization of the API
            apiInitialized.current = false;
            setIsGapiReady(false);
            
            logger.debug('[Auth] Sign out complete');
        }
    }, []);

    // Listen for the userProfileLoaded event
    useEffect(() => {
        const handleUserProfileLoaded = (event: CustomEvent) => {
            logger.debug('User profile loaded event received:', event.detail);
            if (event.detail && event.detail.email) {
                setUserEmail(event.detail.email);
                storeUserEmail(event.detail.email);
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
                        logger.error('Error in auto-refresh of email:', err);
                    });
                }, EMAIL_REFRESH_DELAY_MS);
                
                return () => clearTimeout(timer);
            }
        } else if (!isSignedIn && !isInitializing) {
            // Clear user data when signed out
            setUserEmail(null);
            setUserProfile(null);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refreshUserEmail is not memoized; adding it would re-trigger on every render. Effect intentionally runs based on auth state changes only.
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
            getValidAccessToken,
            refreshSession,
            isGapiReady
        }}>
            {children}
        </AuthContext.Provider>
    );
};