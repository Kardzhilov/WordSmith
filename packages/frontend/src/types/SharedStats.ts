/**
 * Shared character stats for GM viewing
 * This represents the read-only data structure shared via Google Drive links
 */

export interface SharedStats {
  version: string;
  lastUpdated: string; // ISO 8601 timestamp
  characterId: string;
  characterName: string;
  species: string;
  level: number;
  xp: number;
  stats: {
    health: {
      current: number;
      max: number;
    };
    stamina: {
      current: number;
      max: number;
    };
    defence: number;
    regen: number;
    speed: number;
  };
  words: string[]; // Array of word names
}

/**
 * Character sharing status stored in character file
 */
export interface CharacterSharingInfo {
  isSharing: boolean;
  shareFileId?: string; // Google Drive file ID of the shared stats file
  shareLink?: string; // Full shareable link
  lastShared?: string; // ISO 8601 timestamp
}
