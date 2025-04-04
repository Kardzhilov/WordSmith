import { Character } from '../types/Character';
import levelingData from '../data/leveling.json';

// Define LevelStatKeys type to match Character properties that can be leveled up
type LevelStatKeys = 'maxHealth' | 'maxStamina' | 'defense' | 'regenerationRate' | 'speed';

// Function to check if a character has enough XP to level up based on their level
export const canLevelUp = (character: Character): boolean => {
    const level = character.level || 1;
    const xp = character.xp || 0;
    let requiredXP = 0;
    
    // Find the level entry for the current level
    const levelThresholds = levelingData.levels;
    
    // If level is 1, use the XP requirement for level 2-4 (should be 3 XP)
    if (level === 1) {
        // Find the entry for level 2-4
        const level2Entry = levelThresholds.find(entry => entry.levelRange === "2-4");
        requiredXP = level2Entry?.xp || 3; // Default to 3 if not found
    } else {
        // Find the matching level range entry for current level
        for (const levelEntry of levelThresholds) {
            const range = levelEntry.levelRange;
            
            // Check if the range is a single level
            if (!range.includes('-') && !range.includes('+')) {
                if (parseInt(range) === level) {
                    requiredXP = levelEntry.xp;
                    break;
                }
            } 
            // Check if it's a range like "2-4"
            else if (range.includes('-')) {
                const [min, max] = range.split('-').map(n => parseInt(n));
                if (level >= min && level <= max) {
                    requiredXP = levelEntry.xp;
                    break;
                }
            }
            // Check if it's "21+" style range
            else if (range.includes('+')) {
                const min = parseInt(range.replace('+', ''));
                if (level >= min) {
                    requiredXP = levelEntry.xp;
                    break;
                }
            }
        }
    }
    
    // Return true if character has enough XP to level up
    return xp >= requiredXP;
};

// Function to add growth points and level up a character
export const processXpGain = (character: Character): Character => {
    // Create a deep copy to avoid mutation
    const updatedCharacter = JSON.parse(JSON.stringify(character));
    
    // Check if the character can level up based on XP
    if (!canLevelUp(updatedCharacter)) {
        return updatedCharacter;
    }
    
    // Store old level for reward calculation
    const oldLevel = updatedCharacter.level || 1;
    
    // Increase level
    updatedCharacter.level = oldLevel + 1;
    
    // Reset XP to 0
    updatedCharacter.xp = 0;
    
    // Find the level entry for the new level to get rewards
    const newLevel = updatedCharacter.level;
    const levelThresholds = levelingData.levels;
    let rewardsForLevel: string[] = [];
    
    // Find the matching level range entry to get rewards
    for (const levelEntry of levelThresholds) {
        const range = levelEntry.levelRange;
        
        // Check if the range is a single level
        if (!range.includes('-') && !range.includes('+')) {
            if (parseInt(range) === newLevel) {
                rewardsForLevel = levelEntry.rewards || [];
                break;
            }
        } 
        // Check if it's a range like "2-4"
        else if (range.includes('-')) {
            const [min, max] = range.split('-').map(n => parseInt(n));
            if (newLevel >= min && newLevel <= max) {
                rewardsForLevel = levelEntry.rewards || [];
                break;
            }
        }
        // Check if it's "21+" style range
        else if (range.includes('+')) {
            const min = parseInt(range.replace('+', ''));
            if (newLevel >= min) {
                rewardsForLevel = levelEntry.rewards || [];
                break;
            }
        }
    }
    
    // Process level-specific rewards
    
    // Add growth points based on species
    if (updatedCharacter.species) {
        // Calculate base growth gain using species data
        const baseGrowthGain = updatedCharacter.growthGain || 0;
        const modifierGrowthGain = updatedCharacter.modifiers?.levelStats?.growthGain?.amount || 0;
        let totalGrowthGain = baseGrowthGain + modifierGrowthGain;
        
        // Special case for levels 20+ (every even level gets half growth points)
        if (newLevel >= 21 && newLevel % 2 === 0) {
            totalGrowthGain = Math.floor(totalGrowthGain / 2);
        }
        
        // Add growth points if the reward mentions it
        if (rewardsForLevel.some(reward => reward.includes("Growth Points"))) {
            updatedCharacter.growth = (updatedCharacter.growth || 0) + totalGrowthGain;
        }
    }
    
    // Add words based on rewards
    for (const reward of rewardsForLevel) {
        // Words reward (e.g., "+2 Words")
        if (reward.includes("Words")) {
            // Extract the number from the reward string
            const wordMatch = reward.match(/\+(\d+)\s*Words/);
            if (wordMatch && wordMatch[1]) {
                const wordsToAdd = parseInt(wordMatch[1]);
                
                // Add empty word slots
                const currentWords = updatedCharacter.words || [];
                const currentWordsNum = updatedCharacter.wordsNum || currentWords.length;
                const newWordsNum = currentWordsNum + wordsToAdd;
                
                // Ensure we have enough word slots
                while (currentWords.length < newWordsNum) {
                    currentWords.push("");
                }
                
                updatedCharacter.words = currentWords;
                updatedCharacter.wordsNum = newWordsNum;
            }
        }
        
        // Special case for levels 20+ (odd levels get +1 Word)
        if (newLevel >= 21 && newLevel % 2 !== 0 && reward.includes("odd level)")) {
            const currentWords = updatedCharacter.words || [];
            const currentWordsNum = updatedCharacter.wordsNum || currentWords.length;
            
            // Add one empty word slot
            currentWords.push("");
            updatedCharacter.words = currentWords;
            updatedCharacter.wordsNum = currentWordsNum + 1;
        }
        
        // Favored Ability (level 5)
        if (reward.includes("Favored Ability")) {
            updatedCharacter.favAbility = true;
        }
        
        // Interjection rewards (level 10 and 20)
        if (reward.includes("Interjection")) {
            // Extract the number if specified (e.g., "+1 Interjection")
            const interjectionMatch = reward.match(/\+(\d+)\s*Interjection/);
            const interjectionsToAdd = interjectionMatch && interjectionMatch[1] 
                ? parseInt(interjectionMatch[1]) 
                : 1;
            
            // Add interjections
            updatedCharacter.interjections = (updatedCharacter.interjections || 0) + interjectionsToAdd;
        }
    }
    
    return updatedCharacter;
};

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