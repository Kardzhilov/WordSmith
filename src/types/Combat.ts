// Combat-related types for the initiative tracker and combat management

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
  
  // For characters
  characterId?: string;
  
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
  currentTurnIndex: number;
  participants: InitiativeEntry[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  participantsActedThisRound?: string[]; // Track participant IDs who have acted this round
}

export type InitiativeSort = 'ascending' | 'descending';

export interface InitiativeRollOptions {
  rollForEnemies: boolean;
  rollForParty: boolean;
  diceType: 'd20' | 'd100';
  bonus: number;
}
