export interface BaseStats {
    health: number;
    stamina: number;
    regeneration: number;
    speed: number;
    defense: number;
}

export interface LevelStats {
    growthGain: { amount: number };
    health: { cost: number; amount: number };
    stamina: { cost: number; amount: number };
    regeneration: { cost: number; amount: number };
    speed: { cost: number; amount: number };
    defense: { cost: number; amount: number };
}

export interface InheritedSkill {
    name: string;
    description: string;
}

export interface SpeciesStats {
    baseStats: BaseStats;
    levelStats: LevelStats;
    inheritedSkills?: InheritedSkill[];
}

export type SpeciesName = 
    | "Human"
    | "Arcan"
    | "Beastkin"
    | "Changeling"
    | "Dwarf"
    | "Elf"
    | "Ivoran"
    | "Moleman";

export interface SpeciesStatsData {
    [species: string]: SpeciesStats;
}