// Combat-related types for the initiative tracker and combat management
import { SharedStats } from './SharedStats';

export interface StatusEffect {
  id: string;
  name: string;
  description: string;
  duration: number; // rounds remaining, -1 for indefinite
  appliedAt: string; // timestamp
}

export interface InitiativeEntry {
  id: string;
  name: string;
  type: 'character' | 'monster';
  initiative: number;
  isDown: boolean;
  statusEffects?: StatusEffect[];
  
  // For turn delay feature
  delayedThisTurn?: boolean; // Marks if participant delayed their turn this round
  delayTargetId?: string; // ID of participant to act relative to
  delayInsertBefore?: boolean; // If true, act before target; if false, act after target
  
  // For characters
  characterId?: string;
  linkedStats?: SharedStats | null; // Cached stats from player's shared file
  shareFileId?: string; // File ID for refreshing stats
  lastFetched?: string; // ISO timestamp of last stats fetch
  
  // For monsters  
  monsterId?: string;
  monsterData?: {
    health: number;
    defense: number;
    rank: string;
    maxHealth?: number; // For tracking damage
    currentHealth?: number; // For tracking damage
    baseRestCheck?: number; // Original rest check value from monster template
    currentRestCheck?: number; // Current rest check value that increments
  };
  
  // For multiple instances of the same monster
  instanceNumber?: number;
}

export interface CombatSession {
  id: string;
  round: number;
  currentParticipantId: string | null; // Track by ID instead of index for robustness
  participants: InitiativeEntry[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type InitiativeSort = 'ascending' | 'descending';

export interface InitiativeRollOptions {
  rollForEnemies: boolean;
  rollForParty: boolean;
  diceType: 'd20' | 'd100';
  bonus: number;
}
