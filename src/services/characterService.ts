import { Character } from "../types/Character";
import speciesData from '../data/speciesStartStats.json';
import levelingData from '../data/leveling.json';

export const levelUp = (character: Character): Character => {
    let leveledUp = false;

    do {
        const currentLevel = character.level;
        const nextLevel = currentLevel + 1;
        const nextLevelData = levelingData.levels.find(levelData => {
            const [start, end] = levelData.levelRange.split('-').map(Number);
            return (end ? nextLevel >= start && nextLevel <= end : nextLevel === start) || (levelData.levelRange === "21+" && nextLevel >= 21);
        });

        if (!nextLevelData) {
            break; // No level data found for the next level
        }

        // Check if the character has enough XP to level up
        if (character.xp >= nextLevelData.xp) {
            // Apply rewards
            nextLevelData.rewards.forEach(reward => {
                if (reward.includes("Growth Points") && nextLevel <= 20) {
                    const growthGainModifier = character.modifiers?.levelStats?.growthGain?.amount || 0;
                    character.growth += character.growthGain + growthGainModifier;
                }
                if (reward.includes("Favored Ability")) {
                    character.favAbility = true;
                }
                if (reward.includes("Interjection")) {
                    character.interjections += 1;
                }
                const wordsMatch = reward.match(/\+(\d+) Words/);
                if (wordsMatch) {
                    const wordsIncrease = parseInt(wordsMatch[1], 10);
                    character.wordsNum += wordsIncrease;
                }
            });

            // Handle levels above 20 #TODO handle automatically based on leveling.json
            if (nextLevel > 20) {
                if (nextLevel % 2 === 0) {
                    // Even level: 1/2 Growth Points
                    const growthGainModifier = character.modifiers?.levelStats?.growth?.amount || 0;
                    const halfGrowthPoints = Math.ceil((character.growthGain + growthGainModifier) / 2);
                    character.growth += halfGrowthPoints;
                } else {
                    // Odd level: +1 Word
                    character.wordsNum += 1;
                }
            }

            // Level up the character
            character.level = nextLevel;

            // Deduct the XP required for this level-up
            character.xp -= nextLevelData.xp;

            // Update words array length based on wordsNum and modifiers
            const totalWordsNum = character.wordsNum + (character.modifiers?.wordsNum || 0);
            if (character.words.length > totalWordsNum) {
                character.words = character.words.slice(0, totalWordsNum);
            } else {
                while (character.words.length < totalWordsNum) {
                    character.words.push(""); // Add empty strings to match wordsNum
                }
            }

            leveledUp = true;
        } else {
            leveledUp = false;
        }
    } while (leveledUp);

    return character;
};

export const increaseStat = (character: Character, stat: LevelStatKeys): Character => {
    const speciesStats = (speciesData as any)[character.species]?.levelStats;
    if (!speciesStats) {
        throw new Error(`No level stats found for species: ${character.species}`);
    }

    const statCost = speciesStats[stat]?.cost || 0;
    const statModifier = character.modifiers?.levelStats?.[stat]?.cost || 0;
    const totalCost = statCost + statModifier;

    if (character.growth >= totalCost) {
        character.growth -= totalCost;
        const statAmount = speciesStats[stat]?.amount || 0;

        if (stat === 'health') {
            character.currentHealth += statAmount;
            character.maxHealth += statAmount;
        } else if (stat === 'stamina') {
            character.currentStamina += statAmount;
            character.maxStamina += statAmount;
        } else {
            character[stat] += statAmount;
        }

        if (stat === 'wordsNum') {
            const totalWordsNum = character.wordsNum + (character.modifiers?.wordsNum || 0);
            if (character.words.length > totalWordsNum) {
                character.words = character.words.slice(0, totalWordsNum);
            } else {
                while (character.words.length < totalWordsNum) {
                    character.words.push(""); // Add empty strings to match wordsNum
                }
            }
        }
    } else {
        throw new Error(`Not enough growth points to increase ${stat}`);
    }

    return character;
};