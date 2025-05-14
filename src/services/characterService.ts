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
    // This logic should align with getXpNeededForLevel
    if (level < 4) { // Levels 1, 2, 3 need 3 XP to reach next level
        requiredXP = 3;
    } else { // Level 4+ needs 5 XP
        requiredXP = 5;
    }
    // Fallback to levelingData if specific complex rules beyond 3/5 are needed,
    // but for now, progression.md's 3 then 5 rule is simpler and used in getXpNeededForLevel.
    // The original complex parsing of levelingData.levels for requiredXP is kept here
    // for reference but might be redundant if getXpNeededForLevel is the sole source of truth for XP cost.

    // Original logic for complex levelingData.json parsing (can be simplified if 3/5 rule is absolute)
    if (requiredXP === 0) { // Only if the 3/5 rule didn't apply (e.g. future more complex rules)
        if (level === 1) {
            const level2Entry = levelThresholds.find(entry => entry.levelRange === "2-4");
            requiredXP = level2Entry?.xp || 3; 
        } else {
            for (const levelEntry of levelThresholds) {
                const range = levelEntry.levelRange;
                if (!range.includes('-') && !range.includes('+')) {
                    if (parseInt(range) === level) { requiredXP = levelEntry.xp; break; }
                } else if (range.includes('-')) {
                    const [min, max] = range.split('-').map(n => parseInt(n));
                    if (level >= min && level <= max) { requiredXP = levelEntry.xp; break; }
                } else if (range.includes('+')) {
                    const min = parseInt(range.replace('+', ''));
                    if (level >= min) { requiredXP = levelEntry.xp; break; }
                }
            }
        }
    }
    
    return xp >= requiredXP;
};

// Helper function to get XP needed for a specific level based on progression.md
const getXpNeededForLevel = (level: number): number => {
    if (level < 1) level = 1; // Ensure level is at least 1
    // Levels 1, 2, 3 need 3 XP to reach levels 2, 3, 4 respectively.
    // Level 4+ needs 5 XP to reach the next level.
    if (level < 4) return 3;
    return 5;
};

// Helper function to apply rewards (extracted and adapted from old processXpGain)
const applyLevelUpRewards = (characterToUpdate: Character, newLevelReached: number) => {
    const levelThresholds = levelingData.levels;
    let rewardsForLevel: string[] = [];

    // Find rewards for 'newLevelReached'
    for (const levelEntry of levelThresholds) {
        const range = levelEntry.levelRange;
        if (!range.includes('-') && !range.includes('+')) {
            if (parseInt(range) === newLevelReached) { rewardsForLevel = levelEntry.rewards || []; break; }
        } else if (range.includes('-')) {
            const [min, max] = range.split('-').map(n => parseInt(n));
            if (newLevelReached >= min && newLevelReached <= max) { rewardsForLevel = levelEntry.rewards || []; break; }
        } else if (range.includes('+')) {
            const min = parseInt(range.replace('+', ''));
            if (newLevelReached >= min) { rewardsForLevel = levelEntry.rewards || []; break; }
        }
    }

    // Process level-specific rewards
    if (characterToUpdate.species) {
        const baseGrowthGain = characterToUpdate.growthGain || 0;
        const modifierGrowthGain = characterToUpdate.modifiers?.levelStats?.growthGain?.amount || 0;
        let totalGrowthGain = baseGrowthGain + modifierGrowthGain;
        
        if (newLevelReached >= 21 && newLevelReached % 2 === 0) {
            totalGrowthGain = Math.floor(totalGrowthGain / 2);
        }
        
        if (rewardsForLevel.some(reward => reward.includes("Growth Points"))) {
            characterToUpdate.growth = (characterToUpdate.growth || 0) + totalGrowthGain;
        }
    }
    
    for (const reward of rewardsForLevel) {
        if (reward.includes("Words")) {
            const wordMatch = reward.match(/\+(\d+)\s*Words/);
            if (wordMatch && wordMatch[1]) {
                const wordsToAdd = parseInt(wordMatch[1]);
                const currentWords = characterToUpdate.words || [];
                let currentWordsNum = characterToUpdate.wordsNum || currentWords.length;
                
                // Ensure wordsNum reflects actual slots if it's just a counter
                if (currentWords.length > currentWordsNum) currentWordsNum = currentWords.length;


                const newWordsNum = currentWordsNum + wordsToAdd;
                
                while (characterToUpdate.words!.length < newWordsNum) {
                    characterToUpdate.words!.push("");
                }
                characterToUpdate.wordsNum = newWordsNum;
            }
        }
        
        if (newLevelReached >= 21 && newLevelReached % 2 !== 0 && reward.includes("odd level)")) {
            const currentWords = characterToUpdate.words || [];
            let currentWordsNum = characterToUpdate.wordsNum || currentWords.length;
            // Ensure wordsNum reflects actual slots if it's just a counter
            if (currentWords.length > currentWordsNum) currentWordsNum = currentWords.length;

            currentWords.push("");
            characterToUpdate.words = currentWords;
            characterToUpdate.wordsNum = currentWordsNum + 1;
        }
        
        if (reward.includes("Favored Ability")) {
            characterToUpdate.favAbility = true;
        }
        
        if (reward.includes("Interjection")) {
            const interjectionMatch = reward.match(/\+(\d+)\s*Interjection/);
            const interjectionsToAdd = interjectionMatch && interjectionMatch[1] 
                ? parseInt(interjectionMatch[1]) 
                : 1;
            characterToUpdate.interjections = (characterToUpdate.interjections || 0) + interjectionsToAdd;
        }
    }
};

// Function to add growth points and level up a character
export const processXpGain = (character: Character): Character => {
    const updatedCharacter = JSON.parse(JSON.stringify(character));
    
    // Initialize if undefined
    updatedCharacter.level = updatedCharacter.level || 1;
    updatedCharacter.xp = updatedCharacter.xp || 0;
    updatedCharacter.growth = updatedCharacter.growth || 0;
    updatedCharacter.words = updatedCharacter.words || [];
    updatedCharacter.wordsNum = updatedCharacter.wordsNum || updatedCharacter.words.length;
    updatedCharacter.interjections = updatedCharacter.interjections || 0;
    updatedCharacter.modifiers = updatedCharacter.modifiers || {}; // Ensure modifiers object exists

    let currentLevel = updatedCharacter.level;
    let currentXp = updatedCharacter.xp;

    while (true) {
        const xpNeededForThisLevelUp = getXpNeededForLevel(currentLevel);

        if (currentXp >= xpNeededForThisLevelUp) {
            const previousLevel = currentLevel; // For logging or complex reward logic if needed
            currentLevel += 1;
            currentXp -= xpNeededForThisLevelUp;

            // Apply level-up rewards for the new 'currentLevel'
            // Pass the whole character object to be mutated by the rewards function.
            applyLevelUpRewards(updatedCharacter, currentLevel);
            
            console.log(`Leveled up from ${previousLevel} to ${currentLevel}. XP remaining: ${currentXp}`);


        } else {
            // Not enough XP for the current level's progression, break the loop
            break;
        }
    }

    // Update the character object with the final level and remaining XP
    updatedCharacter.level = currentLevel;
    updatedCharacter.xp = currentXp;
    
    // Ensure words array has enough slots if wordsNum was increased by rewards
    if (updatedCharacter.wordsNum > updatedCharacter.words.length) {
        while (updatedCharacter.words.length < updatedCharacter.wordsNum) {
            updatedCharacter.words.push("");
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

export const processDelevel = (character: Character, levelsToDecrease: number): Character => {
    const updatedCharacter = JSON.parse(JSON.stringify(character));

    if (levelsToDecrease <= 0 || levelsToDecrease >= updatedCharacter.level) {
        console.warn("Invalid number of levels to decrease.");
        return character; // Return original character if input is invalid
    }

    const targetLevel = updatedCharacter.level - levelsToDecrease;

    // Iterate downwards for each level being removed
    for (let levelBeingRemoved = updatedCharacter.level; levelBeingRemoved > targetLevel; levelBeingRemoved--) {
        const levelThresholds = levelingData.levels;
        let rewardsForThisLevel: string[] = [];

        // Find rewards that were gained when reaching 'levelBeingRemoved'
        for (const levelEntry of levelThresholds) {
            const range = levelEntry.levelRange;
            if (!range.includes('-') && !range.includes('+')) {
                if (parseInt(range) === levelBeingRemoved) { rewardsForThisLevel = levelEntry.rewards || []; break; }
            } else if (range.includes('-')) {
                const [min, max] = range.split('-').map(n => parseInt(n));
                if (levelBeingRemoved >= min && levelBeingRemoved <= max) { rewardsForThisLevel = levelEntry.rewards || []; break; }
            } else if (range.includes('+')) {
                const minNum = parseInt(range.replace('+', ''));
                if (levelBeingRemoved >= minNum) { rewardsForThisLevel = levelEntry.rewards || []; break; }
            }
        }

        // Reverse rewards for 'levelBeingRemoved'
        if (updatedCharacter.species) {
            const baseGrowthGain = updatedCharacter.growthGain || 0;
            const modifierGrowthGain = updatedCharacter.modifiers?.levelStats?.growthGain?.amount || 0;
            let growthGainedThisLevel = baseGrowthGain + modifierGrowthGain;
            if (levelBeingRemoved >= 21 && levelBeingRemoved % 2 === 0) {
                growthGainedThisLevel = Math.floor(growthGainedThisLevel / 2);
            }
            if (rewardsForThisLevel.some(reward => reward.includes("Growth Points"))) {
                updatedCharacter.growth = Math.max(0, (updatedCharacter.growth || 0) - growthGainedThisLevel);
            }
        }

        for (const reward of rewardsForThisLevel) {
            if (reward.includes("Words")) {
                const wordMatch = reward.match(/\+(\d+)\s*Words/);
                if (wordMatch && wordMatch[1]) {
                    const wordsLost = parseInt(wordMatch[1]);
                    updatedCharacter.wordsNum = Math.max(0, (updatedCharacter.wordsNum || 0) - wordsLost);
                    // Trim empty words from the end if array is longer than new wordsNum
                    if (updatedCharacter.words && updatedCharacter.words.length > updatedCharacter.wordsNum) {
                        updatedCharacter.words = updatedCharacter.words.slice(0, updatedCharacter.wordsNum);
                    }
                }
            }
            if (levelBeingRemoved >= 21 && levelBeingRemoved % 2 !== 0 && reward.includes("odd level)")) {
                 updatedCharacter.wordsNum = Math.max(0, (updatedCharacter.wordsNum || 0) - 1);
                 if (updatedCharacter.words && updatedCharacter.words.length > updatedCharacter.wordsNum) {
                    updatedCharacter.words = updatedCharacter.words.slice(0, updatedCharacter.wordsNum);
                }
            }
            if (reward.includes("Favored Ability") && levelBeingRemoved === 5) { // Assuming Favored Ability is only gained at level 5 as per typical data
                updatedCharacter.favAbility = false;
            }
            if (reward.includes("Interjection")) {
                const interjectionMatch = reward.match(/\+(\d+)\s*Interjection/);
                const interjectionsLost = interjectionMatch && interjectionMatch[1] ? parseInt(interjectionMatch[1]) : 1;
                updatedCharacter.interjections = Math.max(0, (updatedCharacter.interjections || 0) - interjectionsLost);
            }
        }
    }

    updatedCharacter.level = targetLevel;
    
    // Ensure words array matches wordsNum just in case, filling with empty strings if too short (shouldn't happen in delevel)
    // or trimming if too long (already handled above).
    if (updatedCharacter.words && updatedCharacter.words.length < updatedCharacter.wordsNum) {
        while (updatedCharacter.words.length < updatedCharacter.wordsNum) {
            updatedCharacter.words.push("");
        }
    } else if (updatedCharacter.words && updatedCharacter.words.length > updatedCharacter.wordsNum) {
         updatedCharacter.words = updatedCharacter.words.slice(0, updatedCharacter.wordsNum);
    }

    console.log(`De-leveled to ${targetLevel}. Growth: ${updatedCharacter.growth}, WordsNum: ${updatedCharacter.wordsNum}`);
    return updatedCharacter;
};