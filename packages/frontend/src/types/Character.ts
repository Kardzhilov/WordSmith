import { Item } from './Item';
import { Creature } from './Creature';
import { Weapon } from './Weapon';
import { SpecialCombatAbility } from './SpecialCombatAbility';
import { CharacterParties } from './Party';
import { CharacterSharingInfo } from './SharedStats';
import type { CharacterReviewRequest } from '@wordsmith/shared';

export interface LevelUpHistoryEntry {
    timestamp: string;
    fromLevel: number;
    toLevel: number;
    xpConsumed: number;
}

// Define the modifier type separately for clarity
export interface CharacterModifiers {
    maxHealth?: number;
    defense?: number;
    regenerationRate?: number;
    maxStamina?: number;
    speed?: number;
    wordsNum?: number;
    numSpecialAbilities?: number;
    levelStats?: {
        growth?: { amount?: number; cost?: number };
        growthGainedAsBonus?: { amount?: number; cost?: number };
        growthGain?: { amount?: number; cost?: number };
        health?: { cost?: number; amount?: number };
        stamina?: { cost?: number; amount?: number };
        regeneration?: { cost?: number; amount?: number };
        speed?: { cost?: number; amount?: number };
        defense?: { cost?: number; amount?: number };
    };
}

export interface Character {
    schemaVersion?: number;
    id?: string;
    name: string;
    species: string;
    level: number;
    xp: number;
    growth: number;
    growthGain: number;
    age: number; // Added age property
    currentHealth: number;
    maxHealth: number;
    defense: number;
    regenerationRate: number;
    currentStamina: number;
    maxStamina: number;
    speed: number;
    shield: boolean; // Added shield property
    words: string[];
    wordsNum: number;
    favAbility: boolean;
    interjections: number;
    inventory?: Item[];
    creatures?: Creature[]; // Added creatures array
    channelingStone?: string; // The color of the character's channeling stone
    specialCombatAbilities?: SpecialCombatAbility[]; // Add special combat abilities
    notes?: {
        appearance?: string;
        backstory?: string;
        other?: string;
    };
    levelUpHistory?: LevelUpHistoryEntry[];
    modifiers?: CharacterModifiers;
    proficientWeapons?: Weapon[];
    vitalityChecks: { passed: boolean }[];
    parties?: CharacterParties; // Add parties to track joined parties
    credits?: number; // Added for currency
    learnedSkills?: { id?: string; name: string; description: string; }[];
    wordPresets?: WordPreset[];
    sharingInfo?: CharacterSharingInfo;
    portraitFileId?: string;
    /** ISO timestamp of last backend save — used for optimistic concurrency */
    updatedAt?: string;
    /** GM review requests for this character (populated by backend). */
    reviewRequests?: CharacterReviewRequest[];
}

export interface WordPreset {
    /** Stable id used to track GM review state across edits. */
    id?: string;
    name: string;
    /** Indices into the character's `words` array that are active for this preset. */
    selectedWordIndices: number[];
}

export type LevelStatKeys = 'growth' | 'growthGain' | 'health' | 'stamina' | 'regeneration' | 'speed' | 'defense';
