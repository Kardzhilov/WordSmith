// Types for Special Combat Abilities
import type { DamageType } from './Monster';

// Base interface for ability options
export interface AbilityOptionType {
  id: string;
  name: string;
  description: string;
  cost: number;
  damageModifier: number;
  toHitModifier: number;
  category: string;
}

// Damage ability options
export interface DamageOption extends AbilityOptionType {
  type: 'damage';
  subType: 'dice' | 'multiplier' | 'aoe' | 'range' | 'damageType';
  value: string; // The actual value (e.g., "d6", "2x", "3m", "Fire")
  costMultiplier?: number; // Multiplier applied to total ability cost (e.g., 1.5 for Magic, 2.0 for elemental)
}

// Movement ability options
export interface MovementOption extends AbilityOptionType {
  type: 'movement';
  subType: string; // Type of movement (e.g., "teleport", "dash", "fly")
  value: string; // The actual value (e.g., "5m", "10m")
}

// Effect ability options
export interface EffectOption extends AbilityOptionType {
  type: 'effect';
  subType: string; // Type of effect (e.g., "stun", "blind", "knockback")
  duration?: string; // Optional duration for the effect
  save?: string; // Optional save DC for resisting the effect
  value: string; // The actual value or strength of the effect
}

// Union type for all ability options
export type AbilityOptionTypeType = DamageOption | MovementOption | EffectOption;

// A special combat ability is composed of multiple ability options
export interface SpecialCombatAbility {
  id: string;
  name: string;
  description: string;
  characterId: string;
  optionIds: string[]; // IDs of selected options
  componentIds?: string[]; // IDs of selected components from ability tables
  selectedWords?: string[]; // Words selected from character's words list
  baseCost: number;    // Base cost of the ability
  totalCost: number;   // Total cost including options
  successChance: number; // Chance to succeed (d20 roll needed)
  damageBase?: string;   // Base damage formula (e.g. "2d6")
  range?: string;        // Range of the ability
  areaOfEffect?: string; // Area of effect
  duration?: string;     // Duration of the ability
  conditions?: string[]; // Conditions this ability can inflict
  primaryCategory?: 'damage' | 'effect' | 'movement'; // Primary category for the ability
  isFavoredAbility?: boolean; // Whether this is the character's favored ability
  favoredRanges?: string[]; // Available ranges for favored ability to select from
  selectedFavoredRange?: string; // Currently selected range for favored ability
  damageType?: DamageType; // Type of damage dealt (default: Normal)
}

// Interface for ability categories in the data files
export interface AbilityCategory {
  id: string;
  name: string;
  description: string;
  options: Record<string, Omit<AbilityOptionTypeType, 'id'>>; // Changed from array to Record
} 