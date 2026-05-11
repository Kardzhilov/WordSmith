/**
 * Linked character data structure for GM-side management
 */

import { SharedStats } from './SharedStats';

export interface LinkedCharacter {
  id: string; // Unique ID for this linked character entry
  name: string; // Character name (auto-fetched from shared file)
  shareFileId: string; // Google Drive file ID
  shareLink: string; // Full Google Drive link
  lastFetched: string; // ISO 8601 timestamp of last successful fetch
  status: 'connected' | 'disconnected' | 'fetching'; // Connection status
  stats?: SharedStats; // Cached stats from last fetch
}

/**
 * Storage structure for linked characters in GM's Drive
 */
export interface LinkedCharactersData {
  version: string;
  linkedCharacters: LinkedCharacter[];
  lastUpdated: string; // ISO 8601 timestamp
}

/**
 * Status effect applied to characters during combat (GM-only)
 */
export interface StatusEffect {
  id: string;
  name: string;
  duration: number; // Number of turns
  description: string;
  appliedBy: string; // 'GM' or GM name
  appliedAt: string; // ISO 8601 timestamp
}

/**
 * Combat status effects mapping (stored in combat state)
 */
export interface CombatStatusEffects {
  [characterId: string]: StatusEffect[];
}
