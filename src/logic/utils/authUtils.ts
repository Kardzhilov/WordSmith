import { clearAuthData } from '../../utils/cookieUtils';
import { clearGlobalTokenClient } from "./types";
import logger from '../../utils/logger';

export const handleSignoutClick = async (setIsSignedIn: (isSignedIn: boolean) => void) => {
    try {
        logger.debug("Starting sign out process");
        
        // Get the current token before clearing it
        let tokenToRevoke = null;
        if (window.gapi && window.gapi.client) {
            const token = window.gapi.client.getToken();
            if (token && token.access_token) {
                tokenToRevoke = token.access_token;
                window.gapi.client.setToken(null);
                logger.debug("GAPI client token cleared");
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
                    logger.debug("Google token revoked successfully");
                } else {
                    logger.warn("Token revocation returned non-200 status:", response.status);
                }
            } catch (revokeError) {
                logger.warn("Could not revoke token:", revokeError);
            }
        }
        
        // Sign out from auth2 if it exists
        if (window.gapi && window.gapi.auth2) {
            try {
                const authInstance = window.gapi.auth2.getAuthInstance();
                if (authInstance) {
                    logger.debug("Signing out from auth2");
                    await authInstance.signOut();
                    logger.debug("Auth2 sign out complete");
                }
            } catch (authError) {
                logger.error("Error during auth2 signout:", authError);
            }
        }
        
        // Clear all auth data including cookies and local storage
        clearAuthData();
        
        // Clear the global token client
        clearGlobalTokenClient();
        
        // Update the sign in state
        setIsSignedIn(false);
        
        logger.debug("Sign out complete");
    } catch (error) {
        logger.error("Error during signout:", error);
    }
};

// Re-export loadApis from apiLoader module
export { loadApis } from './apiLoader';

// Add a helper function for testing token expiration
export const forceTokenExpiration = () => {
    if (window.gapi && window.gapi.client) {
        const currentToken = window.gapi.client.getToken();
        if (currentToken) {
            logger.debug("Forcing token expiration for testing");
            // Clear the token to simulate expiration
            window.gapi.client.setToken(null);
            return true;
        }
    }
    logger.debug("Could not force token expiration - no active token found");
    return false;
};
