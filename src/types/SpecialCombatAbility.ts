// Types for Special Combat Abilities

// Base interface for ability options
interface AbilityOption {
  id: string;
  name: string;
  description: string;
  cost: number;
}

// Damage ability options
export interface DamageOption extends AbilityOption {
  type: 'damage';
  subType: 'dice' | 'multiplier' | 'aoe' | 'range';
  value: string; // The actual value (e.g., "d6", "2x", "3m")
}

// Movement ability options
export interface MovementOption extends AbilityOption {
  type: 'movement';
  subType: string; // Type of movement (e.g., "teleport", "dash", "fly")
  value: string; // The actual value (e.g., "5m", "10m")
}

// Effect ability options
export interface EffectOption extends AbilityOption {
  type: 'effect';
  subType: string; // Type of effect (e.g., "stun", "blind", "knockback")
  duration?: string; // Optional duration for the effect
  save?: string; // Optional save DC for resisting the effect
  value: string; // The actual value or strength of the effect
}

// Union type for all ability options
export type AbilityOptionType = DamageOption | MovementOption | EffectOption;

// A special combat ability is composed of multiple ability options
export interface SpecialCombatAbility {
  id: string;
  name: string;
  description: string;
  characterId: string;
  optionIds: string[]; // Changed from options: AbilityOptionType[] to just store IDs
  totalCost: number;
  successChance: number;
}

// Interface for ability categories in the data files
export interface AbilityCategory {
  id: string;
  name: string;
  description: string;
  options: Record<string, Omit<AbilityOptionType, 'id'>>; // Changed from array to Record
} 