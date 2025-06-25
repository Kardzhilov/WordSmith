import { triggerAuthError, setGlobalRefreshHandler } from "../../components/common/AuthErrorNotification";
import { getGlobalTokenClient } from "./types";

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
                const globalTokenClient = getGlobalTokenClient();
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
