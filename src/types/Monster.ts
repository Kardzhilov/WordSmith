import { calculateThreatLevel } from '../logic/utils/threatCalculation';

export type DamageType = "Normal" | "Magic" | "Fire" | "Ice" | "Lightning" | "Poison" | "Holy" | "Dark" | "Earth" | "Mental";

export const DAMAGE_TYPES: DamageType[] = [
    "Normal", "Magic", "Fire", "Ice", "Lightning", "Poison", "Holy", "Dark", "Earth", "Mental"
];

export interface Attack {
    name: string;
    toHit: string;
    damage?: string;
    damageType?: DamageType;
    effect?: string;
    range: string;
    target: string;
    exertion: number;
}

export interface Monster {
    // Basic Information
    name: string;
    description: string;
    
    // Core Stats
    health: number;
    defense: number;
    actions: number;
    speed: number;
    movement_types: ("Land" | "Fly" | "Swim" | "Burrow" | "Climb" | "Teleport" | "Hover" | "Levitate")[];
    
    // Combat
    attacks: Attack[];
    specialAbilities?: string[];
    
    // Attributes
    restCheck: number;
    immunities: string[];
    weaknesses?: DamageType[];
    resistances?: DamageType[];
    relations?: string[];
    
    // Classification
    size: "Tiny" | "Small" | "Average" | "Large" | "Huge" | "Colossal";
    type: string[];
    rank: "F" | "E" | "D" | "C" | "B" | "A" | "S";
    attitude: "Friendly" | "Neutral" | "Wary" | "Hostile" | "Predatory";
}

// Helper type for creating new monsters with default values
export interface CreateMonsterData extends Partial<Monster> {
    name: string; // Name is required when creating
}

// Type for monster template/bestiary entry
export interface MonsterTemplate extends Monster {
    id: string;
    category?: string; // Optional categorization for organization
    source?: string; // Source book or creation info
}

// Helper function to calculate threat level for Monster interface
export const getMonsterThreatLevel = (monster: Omit<Monster, 'threatLevel'>): number => {
  return calculateThreatLevel(monster);
};

// Updated Monster interface with calculated threat level
export interface MonsterWithCalculatedThreat extends Omit<Monster, 'threatLevel'> {
    get threatLevel(): number;
}
