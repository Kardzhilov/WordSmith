import { SharedStats } from './SharedStats';

export interface NPC {
  id: string;
  name: string;
  species: string;
  description: string;
  occupation?: string;
  location?: string;
  personality?: string;
  appearance?: string;
  relationships?: string;
  notes?: string;
  stats?: {
    might: number;
    agility: number;
    intellect: number;
    willpower: number;
  };
  skills?: Array<{
    name: string;
    level: number;
  }>;
  equipment?: string[];
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Party {
  id: string;
  name: string;
  description?: string;
  members: Array<{
    id: string; // Unique ID for each member
    characterId?: string; // Reference to existing character
    characterName: string;
    playerName?: string;
    species: string;
    level: number;
    role?: string; // Tank, DPS, Support, etc.
    notes?: string;
    shareLink?: string; // Google Drive share link for live stats
    shareFileId?: string; // Extracted file ID from share link
    linkedStats?: SharedStats | null; // Cached stats from shared file
    lastFetched?: string; // ISO timestamp of last stats fetch
  }>;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PeopleData {
  npcs: NPC[];
  parties: Party[];
}

export interface SpeciesDistribution {
  race: string;
  percentage: number;
}

export interface LocationData {
  name: string;
  species: SpeciesDistribution[];
}

export interface LocationNames {
  maleNames: string[];
  femaleNames: string[];
  nonBinaryNames: string[];
  lastNames: string[];
}

export interface SpeciesSpecificLocationNames {
  [species: string]: LocationNames;
}

export const LOCATION_DATA: Record<string, LocationData> = {
  "Rosethorn": {
    name: "Rosethorn",
    species: [
      { race: "Arcan", percentage: 5 },
      { race: "Beastkin", percentage: 20 },
      { race: "Changeling", percentage: 1 },
      { race: "Dwarf", percentage: 4 },
      { race: "Elf", percentage: 20 },
      { race: "Human", percentage: 50 },
      { race: "Ivorian", percentage: 0 },
      { race: "Mole", percentage: 0 }
    ]
  },
  "Blix": {
    name: "Blix",
    species: [
      { race: "Arcan", percentage: 99 },
      { race: "Beastkin", percentage: 0 },
      { race: "Changeling", percentage: 0 },
      { race: "Dwarf", percentage: 0 },
      { race: "Elf", percentage: 0 },
      { race: "Human", percentage: 0 },
      { race: "Ivorian", percentage: 1 },
      { race: "Mole", percentage: 0 }
    ]
  },
  "Stonewall": {
    name: "Stonewall",
    species: [
      { race: "Arcan", percentage: 0 },
      { race: "Beastkin", percentage: 0 },
      { race: "Changeling", percentage: 0 },
      { race: "Dwarf", percentage: 65 },
      { race: "Elf", percentage: 0 },
      { race: "Human", percentage: 0 },
      { race: "Ivorian", percentage: 0 },
      { race: "Mole", percentage: 35 }
    ]
  },
  "Mayania": {
    name: "Mayania",
    species: [
      { race: "Arcan", percentage: 0 },
      { race: "Beastkin", percentage: 25 },
      { race: "Changeling", percentage: 0 },
      { race: "Dwarf", percentage: 0 },
      { race: "Elf", percentage: 75 },
      { race: "Human", percentage: 0 },
      { race: "Ivorian", percentage: 0 },
      { race: "Mole", percentage: 0 }
    ]
  },
  "Montclair": {
    name: "Montclair",
    species: [
      { race: "Arcan", percentage: 0 },
      { race: "Beastkin", percentage: 15 },
      { race: "Changeling", percentage: 5 },
      { race: "Dwarf", percentage: 0 },
      { race: "Elf", percentage: 5 },
      { race: "Human", percentage: 75 },
      { race: "Ivorian", percentage: 0 },
      { race: "Mole", percentage: 0 }
    ]
  }
};
