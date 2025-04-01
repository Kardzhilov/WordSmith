import { Character } from '../types/Character';

// Define LevelStatKeys type to match Character properties that can be leveled up
type LevelStatKeys = 'maxHealth' | 'maxStamina' | 'defense' | 'regenerationRate' | 'speed';

export const levelUp = (character: Character): Character => {
    // Create a deep copy to avoid mutation
    const updatedCharacter = JSON.parse(JSON.stringify(character));
    
    // Check if growth is available
    if (updatedCharacter.growth <= 0) {
        console.log("No growth points available");
        return updatedCharacter;
    }
    
    // Apply level up
    updatedCharacter.level = (updatedCharacter.level || 0) + 1;
    
    // Subtract growth used
    updatedCharacter.growth -= 1;
    
    // Increase core stats based on species
    if (updatedCharacter.species) {
        const statIncreases = getStatIncreasesForSpecies(updatedCharacter.species);
        
        // Apply increases
        Object.entries(statIncreases).forEach(([stat, value]) => {
            const statKey = stat as keyof Character;
            if (typeof updatedCharacter[statKey] === 'number') {
                updatedCharacter[statKey] = (updatedCharacter[statKey] as number) + value;
            }
        });
    }
    
    return updatedCharacter;
};

// Define a function to get stat increases based on species
const getStatIncreasesForSpecies = (species: string): Record<string, number> => {
    // This would ideally come from a data source
    const defaultIncreases = {
        maxHealth: 5,
        defense: 1,
        maxStamina: 5,
        regenerationRate: 1,
        speed: 1
    };
    
    switch (species.toLowerCase()) {
        case 'human':
            return {
                ...defaultIncreases,
                maxHealth: 8,
                maxStamina: 8
            };
        case 'elf':
            return {
                ...defaultIncreases,
                maxStamina: 10,
                regenerationRate: 2
            };
        case 'dwarf':
            return {
                ...defaultIncreases,
                maxHealth: 10, 
                defense: 2
            };
        default:
            return defaultIncreases;
    }
};

export const increaseStat = (character: Character, stat: LevelStatKeys): Character => {
    // Deep copy to avoid mutation
    const updatedCharacter = JSON.parse(JSON.stringify(character));
    
    // Check if the stat exists and is a number
    if (typeof updatedCharacter[stat] !== 'number') {
        console.error(`Stat ${stat} is not a valid numerical stat`);
        return updatedCharacter;
    }
    
    // Get modifier cost if any
    const statModifier = character.modifiers?.levelStats?.[stat as keyof typeof character.modifiers.levelStats]?.cost || 0;
    
    // Check if enough growth points
    if (updatedCharacter.growth <= statModifier) {
        console.log("Not enough growth points");
        return updatedCharacter;
    }
    
    // How much to increase the stat
    let statAmount = 1;
    
    // Apply increase
    updatedCharacter.growth -= statModifier;
    
    // For maxHealth and maxStamina, increase by more
    if (stat === 'maxHealth' || stat === 'maxStamina') {
        statAmount = 5;
    }
    
    updatedCharacter[stat] += statAmount;
    
    // For maxHealth and maxStamina, also increase current values
    if (stat === 'maxHealth' && typeof updatedCharacter.currentHealth === 'number') {
        updatedCharacter.currentHealth += statAmount;
    }
    if (stat === 'maxStamina' && typeof updatedCharacter.currentStamina === 'number') {
        updatedCharacter.currentStamina += statAmount;
    }
    
    return updatedCharacter;
};