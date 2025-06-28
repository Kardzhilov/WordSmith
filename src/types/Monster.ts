export interface Attack {
    name: string;
    toHit: string;
    damage: string;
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

// Function to calculate threat level based on monster stats
export const calculateThreatLevel = (monster: Omit<Monster, 'threatLevel'>): number => {
    // Base stats weights
    const healthWeight = 0.3;
    const defenseWeight = 0.2;
    const actionsWeight = 3;
    const speedWeight = 0.4;
    
    // Combat weights
    const attacksWeight = 1;
    const specialAbilitiesWeight = 4;
    
    // Calculate base threat from core stats
    let baseThreat = 
        (monster.health * healthWeight) +
        (monster.defense * defenseWeight) +
        (monster.actions * actionsWeight) +
        (monster.speed * speedWeight * 0.1); // Speed contributes less
    
    // Add threat from attacks
    const attackThreat = monster.attacks.reduce((total, attack) => {
        // Simple heuristic: higher exertion usually means more powerful attacks
        return total + (attack.exertion * 2);
    }, 0);
    baseThreat += attackThreat * attacksWeight;

    // Add immunities threat
    const immunitiesThreat = monster.immunities.length * 10; // Each
    baseThreat += immunitiesThreat;
    
    // Add threat from special abilities
    const specialAbilitiesThreat = (monster.specialAbilities?.length || 0) * 2;
    baseThreat += specialAbilitiesThreat * specialAbilitiesWeight;
    
    // Size modifier
    const sizeModifiers = {
        "Tiny": 0.5,
        "Small": 0.8,
        "Average": 1.0,
        "Large": 1.3,
        "Huge": 1.6,
        "Colossal": 2.0
    };
    baseThreat *= sizeModifiers[monster.size];
    
    // Rank modifier (affects the scaling)
    const rankModifiers = {
        "F": 0.5,
        "E": 1.0,
        "D": 1.5,
        "C": 2.0,
        "B": 3.0,
        "A": 4.0,
        "S": 5.0
    };
    baseThreat *= rankModifiers[monster.rank];
    
    // Round to nearest integer, minimum 1
    return Math.max(1, Math.round(baseThreat));
};

// Updated Monster interface with calculated threat level
export interface MonsterWithCalculatedThreat extends Omit<Monster, 'threatLevel'> {
    get threatLevel(): number;
}
