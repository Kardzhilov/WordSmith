import { Campaign, Session } from '../../types/Campaign';
import { handleApiRequest } from "./apiRequestHandler";
import { ensureGameMasterFolderExists } from "./driveFolderUtils";
import { getAccessToken } from "./authTokenUtils";
import logger from '../../utils/logger';

// Find or create the GameMaster folder
export const getGameMasterFolderId = async (): Promise<string> => {
  return await ensureGameMasterFolderExists();
};

// Create a campaign folder inside GameMaster folder
const createCampaignFolder = async (campaignName: string): Promise<string> => {
  const gameMasterFolderId = await getGameMasterFolderId();
  
  // Check if campaign folder already exists
  const searchResponse = await window.gapi.client.drive.files.list({
    q: `name='${campaignName}' and '${gameMasterFolderId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`,
    fields: "files(id, name)",
    spaces: "drive",
  });
  
  if (searchResponse.result.files && searchResponse.result.files.length > 0) {
    return searchResponse.result.files[0].id!;
  }
  
  // Create new campaign folder
  const folderMetadata = {
    name: campaignName,
    parents: [gameMasterFolderId],
    mimeType: 'application/vnd.google-apps.folder'
  };
  
  const createResponse = await window.gapi.client.drive.files.create({
    resource: folderMetadata,
    fields: "id"
  });
  
  return createResponse.result.id!;
};

// Get campaign file name
const getCampaignFileName = (campaignName: string): string => {
  return `${campaignName}.json`;
};

// List all campaigns by scanning campaign folders in GameMaster
export const loadCampaignsFromDrive = async (): Promise<Campaign[]> => {
  try {
    // Check authentication first
    const accessToken = getAccessToken();
    if (!accessToken) {
      logger.debug('No access token available, returning empty campaigns array');
      return [];
    }

    logger.debug('Loading campaigns from Drive...');
    const gameMasterFolderId = await getGameMasterFolderId();
    
    // Search for all folders in GameMaster folder
    const foldersResponse = await window.gapi.client.drive.files.list({
      q: `'${gameMasterFolderId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`,
      fields: "files(id, name)",
      spaces: "drive",
    });
    
    const campaigns: Campaign[] = [];
    
    if (foldersResponse.result.files && foldersResponse.result.files.length > 0) {
      logger.debug(`Found ${foldersResponse.result.files.length} folders in GameMaster directory`);
      
      // Filter out monster rank folders (S, E, F, D, C, B, A) and only process campaign folders
      const monsterRankFolders = ['S', 'E', 'F', 'D', 'C', 'B', 'A'];
      const campaignFolders = foldersResponse.result.files.filter((folder: { name?: string; id?: string }) => 
        folder.name && !monsterRankFolders.includes(folder.name)
      );
      
      logger.debug(`Found ${campaignFolders.length} potential campaign folders`);
      
      // For each campaign folder, try to load the campaign.json file
      for (const folder of campaignFolders) {
        if (folder.id && folder.name) {
          try {
            logger.debug(`Loading campaign: ${folder.name}`);
            const campaign = await loadSingleCampaign(folder.name, folder.id);
            if (campaign) {
              campaigns.push(campaign);
              logger.debug(`Successfully loaded campaign: ${folder.name}`);
            }
          } catch (error) {
            logger.warn(`Failed to load campaign ${folder.name}:`, error);
            // Continue with other campaigns even if one fails
          }
        }
      }
    } else {
      logger.debug('No campaign folders found');
    }
    
    logger.debug(`Loaded ${campaigns.length} campaigns total`);
    return campaigns;
  } catch (error) {
    logger.error('Failed to load campaigns from Drive:', error);
    return [];
  }
};

// Load a single campaign from its folder
export const loadSingleCampaign = async (campaignName: string, campaignFolderId?: string): Promise<Campaign | null> => {
  try {
    // Check authentication
    const accessToken = getAccessToken();
    if (!accessToken) {
      logger.debug(`No access token available for campaign ${campaignName}`);
      return null;
    }

    // If folder ID is not provided, try to find/create the folder
    let folderId = campaignFolderId;
    if (!folderId) {
      folderId = await createCampaignFolder(campaignName);
    }
    
    const fileName = getCampaignFileName(campaignName);
    
    // Search for campaign.json file in campaign folder
    const searchResponse = await window.gapi.client.drive.files.list({
      q: `name='${fileName}' and '${folderId}' in parents and trashed=false`,
      fields: "files(id, name)",
      spaces: "drive",
    });
    
    if (searchResponse.result.files && searchResponse.result.files.length > 0) {
      const fileId = searchResponse.result.files[0].id;
      
      // Download the file content
      const downloadResponse = await window.gapi.client.drive.files.get({
        fileId: fileId,
        alt: 'media'
      });
      
      const content = downloadResponse.body;
      return JSON.parse(content);
    }
    
    // Return null if file doesn't exist
    logger.debug(`No campaign file found for ${campaignName}`);
    return null;
  } catch (error) {
    logger.error(`Failed to load campaign ${campaignName} from Drive:`, error);
    return null;
  }
};

// Save a single campaign to its own file
export const saveSingleCampaign = async (campaign: Campaign): Promise<void> => {
  try {
    // Check authentication
    const accessToken = getAccessToken();
    if (!accessToken) {
      throw new Error('User is not authenticated. Please sign in to save campaign.');
    }

    logger.debug(`Saving campaign: ${campaign.name}`);
    const campaignFolderId = await createCampaignFolder(campaign.name);
    const fileName = getCampaignFileName(campaign.name);
    const content = JSON.stringify(campaign, null, 2);
    
    // Search for existing campaign file
    const searchResponse = await window.gapi.client.drive.files.list({
      q: `name='${fileName}' and '${campaignFolderId}' in parents and trashed=false`,
      fields: "files(id, name)",
      spaces: "drive",
    });
    
    if (searchResponse.result.files && searchResponse.result.files.length > 0) {
      // Update existing file
      const fileId = searchResponse.result.files[0].id;
      
      await window.gapi.client.request({
        path: `https://www.googleapis.com/upload/drive/v3/files/${fileId}`,
        method: 'PATCH',
        params: { uploadType: 'media' },
        headers: { 'Content-Type': 'application/json' },
        body: content
      });
      logger.debug(`Updated existing campaign file: ${fileName}`);
    } else {
      // Create new file using gapi client
      const createResponse = await window.gapi.client.drive.files.create({
        name: fileName,
        parents: [campaignFolderId],
        fields: 'id'
      });
      
      if (!createResponse.result.id) {
        throw new Error('Failed to create campaign file');
      }
      
      // Upload content to the created file
      await window.gapi.client.request({
        path: `https://www.googleapis.com/upload/drive/v3/files/${createResponse.result.id}`,
        method: 'PATCH',
        params: { uploadType: 'media' },
        headers: { 'Content-Type': 'application/json' },
        body: content
      });
      logger.debug(`Created new campaign file: ${fileName}`);
    }
  } catch (error) {
    logger.error(`Failed to save campaign ${campaign.name} to Drive:`, error);
    throw error;
  }
};

// Save campaigns to Google Drive (deprecated - use saveSingleCampaign instead)
export const saveCampaignsToDrive = async (campaigns: Campaign[]): Promise<void> => {
  // Save each campaign individually
  for (const campaign of campaigns) {
    await saveSingleCampaign(campaign);
  }
};

// Delete a campaign and its folder from Google Drive
export const deleteCampaign = async (campaignName: string): Promise<void> => {
  return handleApiRequest(async () => {
    try {
      const accessToken = getAccessToken();
      if (!accessToken) {
        throw new Error('User is not authenticated. Please sign in to delete campaign.');
      }

      const gameMasterFolderId = await getGameMasterFolderId();
      
      // Search for the campaign folder
      const searchResponse = await window.gapi.client.drive.files.list({
        q: `name='${campaignName}' and '${gameMasterFolderId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`,
        fields: "files(id, name)",
        spaces: "drive",
      });
      
      if (searchResponse.result.files && searchResponse.result.files.length > 0) {
        const folderId = searchResponse.result.files[0].id;
        
        // Delete the folder (this will also delete all files inside it)
        await window.gapi.client.drive.files.delete({
          fileId: folderId
        });
      }
    } catch (error) {
      logger.error(`Failed to delete campaign ${campaignName} from Drive:`, error);
      throw error;
    }
  });
};

// Create a new campaign
export const createCampaign = (name: string): Campaign => {
  return {
    id: `campaign_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    name,
    currentSessionNotes: '',
    sessions: [],
    lastAccessed: new Date().toISOString(),
    nextSessionId: 0,
  };
};

// End current session and create a new session entry
export const endSession = (campaign: Campaign): Campaign => {
  if (!campaign.currentSessionNotes.trim()) {
    return campaign;
  }

  const newSession: Session = {
    id: campaign.nextSessionId,
    notes: campaign.currentSessionNotes,
    timestamp: new Date().toISOString(),
    isCollapsed: true,
  };

  return {
    ...campaign,
    currentSessionNotes: '',
    sessions: [...campaign.sessions, newSession],
    nextSessionId: campaign.nextSessionId + 1,
    lastAccessed: new Date().toISOString(),
  };
};

// Update session notes
export const updateSessionNotes = (campaign: Campaign, sessionId: number, notes: string): Campaign => {
  return {
    ...campaign,
    sessions: campaign.sessions.map(session =>
      session.id === sessionId ? { ...session, notes } : session
    ),
    lastAccessed: new Date().toISOString(),
  };
};

// Toggle session collapse state
export const toggleSessionCollapse = (campaign: Campaign, sessionId: number): Campaign => {
  return {
    ...campaign,
    sessions: campaign.sessions.map(session =>
      session.id === sessionId ? { ...session, isCollapsed: !session.isCollapsed } : session
    ),
  };
};

// Update current session notes
export const updateCurrentSessionNotes = (campaign: Campaign, notes: string): Campaign => {
  return {
    ...campaign,
    currentSessionNotes: notes,
    lastAccessed: new Date().toISOString(),
  };
};

// Get last accessed campaign
export const getLastAccessedCampaign = (campaigns: Campaign[]): Campaign | null => {
  if (campaigns.length === 0) return null;
  
  return campaigns.reduce((latest, current) => 
    new Date(current.lastAccessed) > new Date(latest.lastAccessed) ? current : latest
  );
};
