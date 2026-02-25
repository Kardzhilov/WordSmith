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

// Token client interface for Google OAuth token refreshing
export interface TokenClient {
  requestAccessToken: (options?: { prompt?: string; callback?: (response: TokenResponse) => void }) => void;
}

export interface TokenResponse {
  access_token?: string;
  error?: string;
  [key: string]: unknown;
}

// Global token client for token refreshing
export let globalTokenClient: TokenClient | null = null;

export const setGlobalTokenClient = (client: TokenClient | null) => {
  globalTokenClient = client;
};

export const getGlobalTokenClient = () => {
  return globalTokenClient;
};

export const clearGlobalTokenClient = () => {
  globalTokenClient = null;
};
