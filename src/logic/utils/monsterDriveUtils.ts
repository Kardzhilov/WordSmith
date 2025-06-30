import { handleApiRequest } from "./apiRequestHandler";
import { ensureGameMasterFolderExists } from "./driveFolderUtils";
import { Monster } from "../../types/Monster";
import { getAccessToken } from "./authTokenUtils";

export interface GoogleDriveMonster extends Monster {
  _sourceFile: string;
  _rank: string;
  _driveFileId: string;
  _isUserCreated: true;
}

export const saveMonsterToDrive = async (monster: Monster): Promise<string> => {
  return handleApiRequest(async () => {
    try {
      // Check authentication
      const accessToken = getAccessToken();
      if (!accessToken) {
        throw new Error('User is not authenticated. Please sign in to save monsters.');
      }

      // Ensure GameMaster folder exists
      const gameMasterFolderId = await ensureGameMasterFolderExists();
      
      // Ensure rank folder exists within GameMaster folder
      const rankFolderResponse = await window.gapi.client.drive.files.list({
        q: `name='${monster.rank}' and mimeType='application/vnd.google-apps.folder' and '${gameMasterFolderId}' in parents and trashed=false`,
        fields: "files(id, name)",
        spaces: "drive",
      });
      
      let rankFolderId: string;
      
      if (rankFolderResponse.result.files && rankFolderResponse.result.files.length > 0) {
        rankFolderId = rankFolderResponse.result.files[0].id!;
      } else {
        // Create rank folder
        const rankFolderCreateResponse = await window.gapi.client.drive.files.create({
          resource: {
            name: monster.rank,
            mimeType: "application/vnd.google-apps.folder",
            parents: [gameMasterFolderId]
          },
          fields: "id",
        });
        rankFolderId = rankFolderCreateResponse.result.id!;
      }
      
      // Create the monster file
      const fileName = `${monster.name}.json`;
      const fileContent = JSON.stringify(monster, null, 2);
      
      const fileMetadata = {
        name: fileName,
        parents: [rankFolderId],
      };
      
      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(fileMetadata)], { type: 'application/json' }));
      form.append('file', new Blob([fileContent], { type: 'application/json' }));
      
      const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`
        },
        body: form
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      console.log(`Monster "${monster.name}" saved to Google Drive successfully`);
      return result.id;
    } catch (error) {
      console.error(`Error saving monster "${monster.name}" to Google Drive:`, error);
      throw error;
    }
  });
};

export const updateMonsterInDrive = async (fileId: string, monster: Monster): Promise<void> => {
  return handleApiRequest(async () => {
    try {
      // Check authentication
      const accessToken = getAccessToken();
      if (!accessToken) {
        throw new Error('User is not authenticated. Please sign in to update monsters.');
      }

      const fileContent = JSON.stringify(monster, null, 2);
      
      const response = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: fileContent
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      console.log(`Monster updated in Google Drive successfully`);
    } catch (error) {
      console.error(`Error updating monster in Google Drive:`, error);
      throw error;
    }
  });
};

export const loadMonstersFromDrive = async (): Promise<GoogleDriveMonster[]> => {
  return handleApiRequest(async () => {
    try {
      // Check authentication
      const accessToken = getAccessToken();
      if (!accessToken) {
        console.warn('User is not authenticated. Skipping Google Drive monster loading.');
        return [];
      }

      const gameMasterFolderId = await ensureGameMasterFolderExists();
      
      // Get all rank folders (F through S)
      const ranks = ['F', 'E', 'D', 'C', 'B', 'A', 'S'];
      const monsters: GoogleDriveMonster[] = [];
      
      for (const rank of ranks) {
        // Check if rank folder exists
        const rankFolderResponse = await window.gapi.client.drive.files.list({
          q: `name='${rank}' and mimeType='application/vnd.google-apps.folder' and '${gameMasterFolderId}' in parents and trashed=false`,
          fields: "files(id, name)",
          spaces: "drive",
        });
        
        if (!rankFolderResponse.result.files || rankFolderResponse.result.files.length === 0) {
          continue; // Skip if rank folder doesn't exist
        }
        
        const rankFolderId = rankFolderResponse.result.files[0].id!;
        
        // Get all JSON files in the rank folder
        const filesResponse = await window.gapi.client.drive.files.list({
          q: `'${rankFolderId}' in parents and trashed=false and mimeType='application/json'`,
          fields: "files(id, name)",
          spaces: "drive",
        });
        
        if (filesResponse.result.files && filesResponse.result.files.length > 0) {
          // Load each monster file
          for (const file of filesResponse.result.files) {
            try {
              const fileResponse = await window.gapi.client.drive.files.get({
                fileId: file.id!,
                alt: 'media'
              });
              
              const monster = JSON.parse(fileResponse.body) as Monster;
              
              const googleDriveMonster: GoogleDriveMonster = {
                ...monster,
                _sourceFile: file.name!,
                _rank: rank,
                _driveFileId: file.id!,
                _isUserCreated: true
              };
              
              monsters.push(googleDriveMonster);
            } catch (error) {
              console.error(`Error loading monster file ${file.name}:`, error);
            }
          }
        }
      }
      
      console.log(`Loaded ${monsters.length} monsters from Google Drive`);
      return monsters;
    } catch (error) {
      console.error('Error loading monsters from Google Drive:', error);
      throw error;
    }
  });
};

export const copyMonsterInDrive = async (originalMonster: GoogleDriveMonster, newName: string): Promise<string> => {
  const copiedMonster: Monster = {
    ...originalMonster,
    name: newName
  };
  
  return saveMonsterToDrive(copiedMonster);
};

export const deleteMonsterFromDrive = async (fileId: string): Promise<void> => {
  return handleApiRequest(async () => {
    try {
      await window.gapi.client.drive.files.delete({
        fileId: fileId
      });
      
      console.log(`Monster deleted from Google Drive successfully`);
    } catch (error) {
      console.error(`Error deleting monster from Google Drive:`, error);
      throw error;
    }
  });
};

export const renameMonsterFile = async (fileId: string, newName: string): Promise<void> => {
  return handleApiRequest(async () => {
    try {
      const fileName = `${newName}.json`;
      
      await window.gapi.client.drive.files.update({
        fileId: fileId,
        resource: {
          name: fileName
        }
      });
      
      console.log(`Monster file renamed to "${fileName}" successfully`);
    } catch (error) {
      console.error(`Error renaming monster file:`, error);
      throw error;
    }
  });
};

export const moveMonsterToRankFolder = async (fileId: string, newRank: string): Promise<void> => {
  return handleApiRequest(async () => {
    try {
      // Ensure GameMaster folder exists
      const gameMasterFolderId = await ensureGameMasterFolderExists();
      
      // Get current file info to check its current parent
      const currentFile = await window.gapi.client.drive.files.get({
        fileId: fileId,
        fields: 'parents'
      });
      
      // Ensure new rank folder exists
      const rankFolderResponse = await window.gapi.client.drive.files.list({
        q: `name='${newRank}' and mimeType='application/vnd.google-apps.folder' and '${gameMasterFolderId}' in parents and trashed=false`,
        fields: "files(id, name)",
        spaces: "drive",
      });
      
      let newRankFolderId: string;
      
      if (rankFolderResponse.result.files && rankFolderResponse.result.files.length > 0) {
        newRankFolderId = rankFolderResponse.result.files[0].id!;
      } else {
        // Create rank folder
        const rankFolderCreateResponse = await window.gapi.client.drive.files.create({
          resource: {
            name: newRank,
            mimeType: "application/vnd.google-apps.folder",
            parents: [gameMasterFolderId]
          },
          fields: "id",
        });
        newRankFolderId = rankFolderCreateResponse.result.id!;
      }
      
      // Move the file to the new rank folder
      const previousParents = currentFile.result.parents?.join(',');
      
      await window.gapi.client.drive.files.update({
        fileId: fileId,
        addParents: newRankFolderId,
        removeParents: previousParents,
        fields: 'id, parents'
      });
      
      console.log(`Monster file moved to rank "${newRank}" folder successfully`);
    } catch (error) {
      console.error(`Error moving monster file to rank folder:`, error);
      throw error;
    }
  });
};
