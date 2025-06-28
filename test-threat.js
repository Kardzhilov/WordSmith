// Simple test for threat level calculation
const calculateThreatLevel = (monster) => {
    // Base stats weights
    const healthWeight = 0.3;
    const defenseWeight = 0.2;
    const actionsWeight = 0.15;
    const speedWeight = 0.1;
    
    // Combat weights
    const attacksWeight = 0.15;
    const specialAbilitiesWeight = 0.1;
    
    // Calculate base threat from core stats
    let baseThreat = 
        (monster.health * healthWeight) +
        (monster.defense * defenseWeight) +
        (monster.actions * actionsWeight) +
        (monster.speed * speedWeight * 0.1); // Speed contributes less
    
    // Add threat from attacks
    const attackThreat = monster.attacks.reduce((total, attack) => {
        return total + (attack.exertion * 2);
    }, 0);
    baseThreat += attackThreat * attacksWeight;
    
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
    
    // Rank modifier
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
    
    return Math.max(1, Math.round(baseThreat));
};

// Test creatures
const goblin = {
    health: 15,
    defense: 4,
    actions: 3,
    speed: 6,
    attacks: [
        { exertion: 1 },
        { exertion: 1 },
        { exertion: 2 }
    ],
    specialAbilities: ["ability1", "ability2", "ability3", "ability4"],
    size: "Small",
    rank: "E"
};

const chicken = {
    health: 2,
    defense: 1,
    actions: 1,
    speed: 3,
    attacks: [{ exertion: 0 }],
    specialAbilities: ["ability1", "ability2"],
    size: "Tiny",
    rank: "F"
};

const cow = {
    health: 12,
    defense: 2,
    actions: 1,
    speed: 3,
    attacks: [{ exertion: 1 }, { exertion: 2 }],
    specialAbilities: ["ability1", "ability2"],
    size: "Large",
    rank: "F"
};

console.log("Threat Level Calculations:");
console.log(`Goblin (E-rank, Small): ${calculateThreatLevel(goblin)}`);
console.log(`Chicken (F-rank, Tiny): ${calculateThreatLevel(chicken)}`);
console.log(`Cow (F-rank, Large): ${calculateThreatLevel(cow)}`);
