import logger from '../../utils/logger';
/**
 * Helper function to get the current access token for Google API requests
 */
export const getAccessToken = (): string | null => {
  // Try to get the token from the GAPI client first (newer approach)
  if (window.gapi && window.gapi.client) {
    const token = window.gapi.client.getToken();
    if (token && token.access_token) {
      return token.access_token;
    }
  }

  // Fallback to auth2 instance if available (older approach)
  if (window.gapi && window.gapi.auth2) {
    try {
      const authInstance = window.gapi.auth2.getAuthInstance();
      if (authInstance && authInstance.isSignedIn && authInstance.isSignedIn.get()) {
        const currentUser = authInstance.currentUser.get();
        if (currentUser) {
          const authResponse = currentUser.getAuthResponse();
          if (authResponse && authResponse.access_token) {
            return authResponse.access_token;
          }
        }
      }
    } catch (error) {
      logger.warn('Error getting token from auth2 instance:', error);
    }
  }

  logger.error('No access token available');
  return null;
};

/**
 * Helper function to check if user is authenticated
 */
export const isAuthenticated = (): boolean => {
  return getAccessToken() !== null;
};
