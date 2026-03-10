import { triggerAuthError, setGlobalRefreshHandler } from "../../components/common/AuthErrorNotification";
import { getGlobalTokenClient, TokenResponse } from "./types";
import logger from '../../utils/logger';

// Higher-order function to handle API request errors
export const handleApiRequest = async <T>(requestFunction: () => Promise<T>): Promise<T> => {
    try {
        return await requestFunction();
    } catch (error: unknown) {
        const apiError = error as { result?: { error?: string }; status?: number };
        // Check if this is a token error (authorization issue)
        if (apiError.result && (apiError.result.error === "invalid_grant" || 
                            apiError.result.error === "unauthorized_client" ||
                            apiError.result.error === "interaction_required" ||
                            apiError.status === 401 || apiError.status === 403)) {
            logger.debug("Token expired or authorization error, attempting to refresh...");
            try {
                // If token refresh mechanism is available
                const globalTokenClient = getGlobalTokenClient();
                if (globalTokenClient) {
                    // First try silent refresh with prompt=none
                    try {
                        await new Promise<void>((resolve, reject) => {
                            logger.debug("Attempting silent token refresh...");
                            globalTokenClient.requestAccessToken({
                                prompt: 'none',  // Try silently first
                                callback: (tokenResponse: TokenResponse) => {
                                    if (tokenResponse.error) {
                                        // Check for interaction_required error
                                        logger.warn("Silent refresh failed:", tokenResponse.error);
                                        
                                        if (tokenResponse.error === "interaction_required") {
                                            // This is expected in some cases, we need user interaction
                                            logger.debug("Interaction required, triggering auth prompt");
                                            reject(new Error('interaction_required'));
                                        } else {
                                            reject(new Error('Silent token refresh failed: ' + tokenResponse.error));
                                        }
                                    } else {
                                        window.gapi.client.setToken(tokenResponse);
                                        logger.debug("Access token refreshed silently");
                                        resolve();
                                    }
                                }
                            });
                        });
                        
                        // Retry the original request with new token
                        logger.debug("Retrying operation with new token...");
                        try {
                            return await requestFunction();
                        } catch (retryError) {
                            logger.error("Failed retry with new token:", retryError);
                            throw retryError;
                        }
                    } catch (silentRefreshError: unknown) {
                        const refreshErr = silentRefreshError as Error;
                        // Check if this was an interaction_required error
                        if (refreshErr.message === 'interaction_required') {
                            logger.debug("Need user interaction for token refresh");
                            
                            // Set up the refresh handler that will refresh the token when called
                            setGlobalRefreshHandler(() => {
                                logger.debug("Token refresh handler called by user");
                                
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
                            logger.error("Failed to refresh token silently:", silentRefreshError);
                            triggerAuthError("Session expired. Please log in again.");
                        }
                        
                        throw new Error("Token refresh failed. User interaction required.");
                    }
                } else {
                    // Token refresh mechanism not available
                    logger.error("Token refresh not available. User must log in again.");
                    triggerAuthError("Session expired. Please log in again.");
                    throw new Error("Session expired. Please log in again.");
                }
            } catch (refreshError) {
                logger.error("Failed to refresh token:", refreshError);
                // Notification already triggered in inner catch blocks
                throw new Error("Authentication error. Please log in again.");
            }
        }
        // If not a token error, rethrow the original error
        throw error;
    }
};
