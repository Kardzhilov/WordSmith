import { NPC, Party, PeopleData, LOCATION_DATA, SpeciesDistribution, LocationNames, SpeciesSpecificLocationNames } from '../../types/People';
import { getGameMasterFolderId } from './campaignUtils';
import { getAccessToken } from './authTokenUtils';
import namesData from '../../data/names.json';
import logger from '../../utils/logger';

// Create a new NPC
export const createNPC = (
  name: string,
  species: string,
  description: string
): NPC => {
  const now = new Date().toISOString();
  return {
    id: `npc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    name,
    species,
    description,
    createdAt: now,
    updatedAt: now,
  };
};

// Create a new Party
export const createParty = (
  name: string,
  description?: string
): Party => {
  const now = new Date().toISOString();
  return {
    id: `party_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    name,
    description,
    members: [],
    createdAt: now,
    updatedAt: now,
  };
};

// Load people data from Google Drive
export const loadPeopleFromDrive = async (): Promise<PeopleData> => {
  try {
    logger.debug('Loading people data from Drive...');
    const accessToken = getAccessToken();
    if (!accessToken) {
      throw new Error('User is not authenticated. Please sign in to load people data.');
    }

    const gameMasterFolderId = await getGameMasterFolderId();
    
    // Look for people.json file in GameMaster folder
    const filesResponse = await window.gapi.client.drive.files.list({
      q: `'${gameMasterFolderId}' in parents and name='people.json' and trashed=false`,
      fields: "files(id, name)",
      spaces: "drive",
    });

    if (filesResponse.result.files && filesResponse.result.files.length > 0) {
      const fileId = filesResponse.result.files[0].id;
      if (fileId) {
        logger.debug('Found people.json file, loading...');
        const fileResponse = await window.gapi.client.drive.files.get({
          fileId: fileId,
          alt: 'media'
        });

        const peopleData: PeopleData = JSON.parse(fileResponse.body);
        logger.debug(`Loaded ${peopleData.npcs?.length || 0} NPCs and ${peopleData.parties?.length || 0} parties`);
        return peopleData;
      }
    }

    logger.debug('No people.json file found, returning empty data');
    return { npcs: [], parties: [] };
  } catch (error) {
    logger.error('Failed to load people data from Drive:', error);
    throw error;
  }
};

// Save people data to Google Drive
export const savePeopleToDrive = async (peopleData: PeopleData): Promise<void> => {
  try {
    logger.debug('Saving people data to Drive...');
    const accessToken = getAccessToken();
    if (!accessToken) {
      throw new Error('User is not authenticated. Please sign in to save people data.');
    }

    const gameMasterFolderId = await getGameMasterFolderId();
    const fileName = 'people.json';
    const content = JSON.stringify(peopleData, null, 2);
    
    // Check if file already exists
    const filesResponse = await window.gapi.client.drive.files.list({
      q: `'${gameMasterFolderId}' in parents and name='${fileName}' and trashed=false`,
      fields: "files(id)",
      spaces: "drive",
    });

    if (filesResponse.result.files && filesResponse.result.files.length > 0) {
      // Update existing file
      const fileId = filesResponse.result.files[0].id;
      if (fileId) {
        await window.gapi.client.request({
          path: `https://www.googleapis.com/upload/drive/v3/files/${fileId}`,
          method: 'PATCH',
          params: { uploadType: 'media' },
          headers: { 'Content-Type': 'application/json' },
          body: content
        });
        logger.debug('Updated existing people.json file');
      }
    } else {
      // Create new file
      const createResponse = await window.gapi.client.drive.files.create({
        name: fileName,
        parents: [gameMasterFolderId],
        fields: 'id'
      });
      
      if (!createResponse.result.id) {
        throw new Error('Failed to create people.json file');
      }
      
      // Upload content to the created file
      await window.gapi.client.request({
        path: `https://www.googleapis.com/upload/drive/v3/files/${createResponse.result.id}`,
        method: 'PATCH',
        params: { uploadType: 'media' },
        headers: { 'Content-Type': 'application/json' },
        body: content
      });
      logger.debug('Created new people.json file');
    }
  } catch (error) {
    logger.error('Failed to save people data to Drive:', error);
    throw error;
  }
};

// Add or update an NPC
export const saveNPC = (peopleData: PeopleData, npc: NPC): PeopleData => {
  const updatedNPC = { ...npc, updatedAt: new Date().toISOString() };
  const existingIndex = peopleData.npcs.findIndex((n: NPC) => n.id === npc.id);
  
  if (existingIndex >= 0) {
    // Update existing NPC
    const updatedNPCs = [...peopleData.npcs];
    updatedNPCs[existingIndex] = updatedNPC;
    return { ...peopleData, npcs: updatedNPCs };
  } else {
    // Add new NPC
    return { ...peopleData, npcs: [...peopleData.npcs, updatedNPC] };
  }
};

// Delete an NPC
export const deleteNPC = (peopleData: PeopleData, npcId: string): PeopleData => {
  return {
    ...peopleData,
    npcs: peopleData.npcs.filter((npc: NPC) => npc.id !== npcId)
  };
};

// Add or update a Party
export const saveParty = (peopleData: PeopleData, party: Party): PeopleData => {
  const updatedParty = { ...party, updatedAt: new Date().toISOString() };
  const existingIndex = peopleData.parties.findIndex((p: Party) => p.id === party.id);
  
  if (existingIndex >= 0) {
    // Update existing Party
    const updatedParties = [...peopleData.parties];
    updatedParties[existingIndex] = updatedParty;
    return { ...peopleData, parties: updatedParties };
  } else {
    // Add new Party
    return { ...peopleData, parties: [...peopleData.parties, updatedParty] };
  }
};

// Delete a Party
export const deleteParty = (peopleData: PeopleData, partyId: string): PeopleData => {
  return {
    ...peopleData,
    parties: peopleData.parties.filter((party: Party) => party.id !== partyId)
  };
};

// Generate random NPC with optional location-based species distribution
export const generateRandomNPC = async (location?: string, gender?: 'male' | 'female' | 'nonbinary' | 'random'): Promise<Partial<NPC>> => {
  let selectedSpecies: string;
  let selectedFirstName: string;
  let selectedLastName: string;
  let selectedLocation = location;
  
  if (location && LOCATION_DATA[location]) {
    // Use location-based species distribution
    const locationData = LOCATION_DATA[location];
    selectedSpecies = selectSpeciesByDistribution(locationData.species);
    
    // Select name based on gender and location
    let actualGender = gender;
    if (gender === 'random' || !gender) {
      const genders: ('male' | 'female' | 'nonbinary')[] = ['male', 'female', 'nonbinary'];
      actualGender = getRandomFromArray(genders);
    }
    
    // Get names from JSON data
    const locationNamesData = (namesData as Record<string, LocationNames | SpeciesSpecificLocationNames>)[location];
    if (locationNamesData) {
      let nameSet: LocationNames;
      
      // Check if this location has species-specific names (like Stonewall)
      if (location === 'Stonewall' && 'Dwarf' in locationNamesData && 'Mole' in locationNamesData) {
        // Use species-specific names for Stonewall
        const speciesSpecificData = locationNamesData as SpeciesSpecificLocationNames;
        if (selectedSpecies === 'Dwarf' && speciesSpecificData.Dwarf) {
          nameSet = speciesSpecificData.Dwarf;
        } else if (selectedSpecies === 'Mole' && speciesSpecificData.Mole) {
          nameSet = speciesSpecificData.Mole;
        } else {
          // Fallback to Dwarf names if species not found (shouldn't happen in Stonewall)
          nameSet = speciesSpecificData.Dwarf || speciesSpecificData.Mole;
        }
      } else {
        // Use regular location names for other locations
        nameSet = locationNamesData as LocationNames;
      }
      
      // Select first name based on gender
      if (actualGender === 'male') {
        selectedFirstName = getRandomFromArray(nameSet.maleNames);
      } else if (actualGender === 'female') {
        selectedFirstName = getRandomFromArray(nameSet.femaleNames);
      } else {
        selectedFirstName = getRandomFromArray(nameSet.nonBinaryNames);
      }
      
      // Select last name (shared by all genders)
      selectedLastName = getRandomFromArray(nameSet.lastNames);
    } else {
      // Fallback to generic names if location not found in names data
      const genericFirstNames = [
        'Aiden', 'Aria', 'Baric', 'Bella', 'Cael', 'Dara', 'Ewan', 'Fira', 'Gareth', 'Hana',
        'Ian', 'Jora', 'Kael', 'Luna', 'Magnus', 'Nira', 'Owen', 'Piper', 'Quinn', 'Raven',
        'Soren', 'Tara', 'Ulric', 'Vera', 'Willem', 'Xara', 'Yorick', 'Zara'
      ];
      const genericLastNames = [
        'Ashworth', 'Blackwood', 'Greenwood', 'Sterling', 'Whitmore', 'Ravencrest', 'Thornfield',
        'Silverstone', 'Goldleaf', 'Ironforge', 'Stormwind', 'Brightblade', 'Shadowmere'
      ];
      selectedFirstName = getRandomFromArray(genericFirstNames);
      selectedLastName = getRandomFromArray(genericLastNames);
    }
  } else {
    // Fallback to random selection if no location specified
    const allSpecies = ['Human', 'Elf', 'Dwarf', 'Ivorian', 'Changeling', 'Beastkin', 'Arcan', 'Mole'];
    selectedSpecies = getRandomFromArray(allSpecies);
    
    // Use generic fantasy names if no location
    const genericFirstNames = [
      'Aiden', 'Aria', 'Baric', 'Bella', 'Cael', 'Dara', 'Ewan', 'Fira', 'Gareth', 'Hana',
      'Ian', 'Jora', 'Kael', 'Luna', 'Magnus', 'Nira', 'Owen', 'Piper', 'Quinn', 'Raven',
      'Soren', 'Tara', 'Ulric', 'Vera', 'Willem', 'Xara', 'Yorick', 'Zara'
    ];
    const genericLastNames = [
      'Ashworth', 'Blackwood', 'Greenwood', 'Sterling', 'Whitmore', 'Ravencrest', 'Thornfield',
      'Silverstone', 'Goldleaf', 'Ironforge', 'Stormwind', 'Brightblade', 'Shadowmere'
    ];
    selectedFirstName = getRandomFromArray(genericFirstNames);
    selectedLastName = getRandomFromArray(genericLastNames);
    
    // If no location specified, randomly select one
    const locations = Object.keys(LOCATION_DATA);
    selectedLocation = getRandomFromArray(locations);
  }
  
  const occupations = [
    'Merchant', 'Blacksmith', 'Scholar', 'Guard', 'Tavern Keeper', 'Healer', 'Farmer', 
    'Artisan', 'Courier', 'Hunter', 'Fisherman', 'Baker', 'Scribe', 'Alchemist', 'Bard'
  ];
  
  const personalities = [
    'Cheerful and optimistic', 'Gruff but kind-hearted', 'Mysterious and secretive',
    'Wise and patient', 'Hot-tempered but loyal', 'Cautious and careful', 'Bold and adventurous',
    'Gentle and compassionate', 'Stern but fair', 'Witty and sarcastic', 'Nervous and anxious',
    'Confident and charismatic', 'Quiet and observant', 'Eccentric and unpredictable'
  ];
  
  const randomOccupation = getRandomFromArray(occupations);
  const randomPersonality = getRandomFromArray(personalities);
  
  // Combine first and last name
  const fullName = `${selectedFirstName} ${selectedLastName}`;
  
  return {
    name: fullName,
    species: selectedSpecies,
    location: selectedLocation,
    occupation: randomOccupation,
    personality: randomPersonality,
    description: `A ${selectedSpecies.toLowerCase()} ${randomOccupation.toLowerCase()} from ${selectedLocation} with a ${randomPersonality.toLowerCase()} demeanor.`,
    stats: {
      might: Math.floor(Math.random() * 10) + 1,
      agility: Math.floor(Math.random() * 10) + 1,
      intellect: Math.floor(Math.random() * 10) + 1,
      willpower: Math.floor(Math.random() * 10) + 1,
    }
  };
};

// Helper function to select species based on percentage distribution
const selectSpeciesByDistribution = (distributions: SpeciesDistribution[]): string => {
  const random = Math.random() * 100;
  let cumulative = 0;
  
  for (const dist of distributions) {
    cumulative += dist.percentage;
    if (random <= cumulative) {
      return dist.race;
    }
  }
  
  // Fallback to first species if something goes wrong
  return distributions[0]?.race || 'Human';
};

// Helper function to get random item from array
const getRandomFromArray = <T>(array: T[]): T => {
  return array[Math.floor(Math.random() * array.length)];
};
