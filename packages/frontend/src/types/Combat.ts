import { SharedStats } from './SharedStats';
import type { CombinedMonster } from '../services/monsterService';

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

  /** Team id this participant fights for (N-team encounters). Optional; legacy entries have none. */
  team?: string;
  /** GM-facing team label, carried so renamed teams survive into the persisted combat session. */
  teamLabel?: string;

  delayedThisTurn?: boolean; // Marks if participant delayed their turn this round
  delayTargetId?: string; // ID of participant to act relative to
  delayInsertBefore?: boolean; // If true, act before target; if false, act after target

  characterId?: string;
  linkedStats?: SharedStats | null; // Cached stats from player's shared file
  shareFileId?: string; // File ID for refreshing stats
  lastFetched?: string; // ISO timestamp of last stats fetch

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

/**
 * Unified Start-Combat payload (architecture C1). A single typed channel carries every selected
 * encounter combatant — characters and monsters — tagged by team, from the builder through to the
 * Initiative Tracker, which maps it to `InitiativeEntry[]`.
 */
export type StartCombatParticipant =
  | {
      kind: 'character';
      team: string;
      teamLabel: string;
      characterId: string;
      name: string;
      linkedStats?: SharedStats | null;
      shareFileId?: string;
      lastFetched?: string;
    }
  | {
      kind: 'monster';
      team: string;
      teamLabel: string;
      monster: CombinedMonster;
      quantity: number;
    };
