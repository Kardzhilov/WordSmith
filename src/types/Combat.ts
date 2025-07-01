// Combat-related types for the initiative tracker and combat management

export interface InitiativeEntry {
  id: string;
  name: string;
  type: 'character' | 'monster';
  initiative: number;
  isDown: boolean;
  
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
}

export type InitiativeSort = 'ascending' | 'descending';

export interface InitiativeRollOptions {
  rollForEnemies: boolean;
  rollForParty: boolean;
  diceType: 'd20' | 'd100';
  bonus: number;
}
