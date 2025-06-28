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

// Global token client for token refreshing
export let globalTokenClient: any = null;

export const setGlobalTokenClient = (client: any) => {
  globalTokenClient = client;
};

export const getGlobalTokenClient = () => {
  return globalTokenClient;
};

export const clearGlobalTokenClient = () => {
  globalTokenClient = null;
};
