import { Item } from './Item';
import { Weapon } from './Weapon';

export interface Character {
    id?: string; // Add the id property
    name: string;
    species: string;
    level: number;
    xp: number;
    growth: number;
    growthGain: number;
    currentHealth: number;
    maxHealth: number;
    defense: number;
    regenerationRate: number;
    currentStamina: number;
    maxStamina: number;
    speed: number;
    words: string[];
    wordsNum: number;
    favAbility: boolean;
    interjections: number;
    inventory?: Item[];
    notes?: {
        appearance?: string;
        backstory?: string;
        other?: string;
    };
    modifiers?: {
        maxHealth?: number;
        defense?: number;
        regenerationRate?: number;
        maxStamina?: number;
        speed?: number;
        wordsNum?: number;
        levelStats?: {
            growth?: { amount?: number };
            growthGainedAsBonus?: { amount?: number };
            growthGain?: { amount?: number };
            health?: { cost?: number; amount?: number };
            stamina?: { cost?: number; amount?: number };
            regeneration?: { cost?: number; amount?: number };
            speed?: { cost?: number; amount?: number };
            defense?: { cost?: number; amount?: number };
        };
    };
    proficientWeapons?: Weapon[];
    vitalityChecks: { passed: boolean }[];
}

export type LevelStatKeys = 'growth' | 'growthGain' | 'health' | 'stamina' | 'regeneration' | 'speed' | 'defense';
