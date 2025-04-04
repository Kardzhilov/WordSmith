import React, { createContext, useState, ReactNode, useEffect } from 'react';

interface AuthContextProps {
    isSignedIn: boolean;
    setIsSignedIn: React.Dispatch<React.SetStateAction<boolean>>;
    userEmail: string | null;
    setUserEmail: React.Dispatch<React.SetStateAction<string | null>>;
    getCurrentUserEmail: () => string | null;
    refreshUserEmail: () => Promise<string | null>;
}

export const AuthContext = createContext<AuthContextProps>({
    isSignedIn: false,
    setIsSignedIn: () => null,
    userEmail: null,
    setUserEmail: () => null,
    getCurrentUserEmail: () => null,
    refreshUserEmail: async () => null,
});

interface AuthContextProviderProps {
    children: ReactNode;
}

type UserProfile = {
    email: string;
    name: string;
    picture: string;
}

export const AuthContextProvider: React.FC<AuthContextProviderProps> = ({ children }) => {
    const [isSignedIn, setIsSignedIn] = useState<boolean>(false);
    const [userEmail, setUserEmail] = useState<string | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

    // Function to directly get the current user email
    const getCurrentUserEmail = (): string | null => {
        if (userEmail) {
            return userEmail;
        }

        if (userProfile?.email) {
            return userProfile.email;
        }

        // Try to get from token directly if we have a token with direct API access
        if (window.gapi?.client?.getToken()?.access_token) {
            return null; // We'll handle this via refreshUserEmail which makes an API call
        }

        return null;
    };

    // Function to forcefully get or refresh the user email
    const refreshUserEmail = async (): Promise<string | null> => {
        try {
            if (!isSignedIn) {
                console.log('Not signed in, cannot refresh email');
                return null;
            }

            console.log('Attempting to refresh user email...');

            // Try direct fetch first
            const directEmail = getCurrentUserEmail();
            if (directEmail) {
                console.log('Got email directly:', directEmail);
                setUserEmail(directEmail);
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

    // Listen for the userProfileLoaded event
    useEffect(() => {
        const handleUserProfileLoaded = (event: CustomEvent) => {
            console.log('User profile loaded event received:', event.detail);
            if (event.detail && event.detail.email) {
                setUserEmail(event.detail.email);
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
        if (isSignedIn) {
            // If we're signed in but don't have an email yet, try to refresh it
            if (!userEmail) {
                const timer = setTimeout(() => {
                    refreshUserEmail().catch(err => {
                        console.error('Error in auto-refresh of email:', err);
                    });
                }, 1000);
                
                return () => clearTimeout(timer);
            }
        } else {
            // Clear user data when signed out
            setUserEmail(null);
            setUserProfile(null);
        }
    }, [isSignedIn, userEmail]);

    return (
        <AuthContext.Provider value={{ 
            isSignedIn, 
            setIsSignedIn, 
            userEmail, 
            setUserEmail,
            getCurrentUserEmail,
            refreshUserEmail
        }}>
            {children}
        </AuthContext.Provider>
    );
};