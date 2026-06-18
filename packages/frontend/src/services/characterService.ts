import { Character } from '../types/Character';
import levelingData from '../data/leveling.json';
import logger from '../utils/logger';

type LevelStatKeys = 'maxHealth' | 'maxStamina' | 'defense' | 'regenerationRate' | 'speed';


const getXpNeededForLevel = (level: number): number => {
    if (level < 1) level = 1;
    const target = level + 1;
    for (const entry of levelingData.levels) {
        const range = entry.levelRange;
        if (range.includes('+')) {
            const min = parseInt(range.replace('+', ''));
            if (target >= min) return entry.xp;
        } else if (range.includes('-')) {
            const [min, max] = range.split('-').map(n => parseInt(n));
            if (target >= min && target <= max) return entry.xp;
        } else {
            if (target === parseInt(range)) return entry.xp;
        }
    }
    return levelingData.levels[levelingData.levels.length - 1]?.xp ?? 5;
};


export const canLevelUp = (character: Character): boolean => {
    const level = character.level || 1;
    const xp = character.xp || 0;
    return xp >= getXpNeededForLevel(level);
};

const applyLevelUpRewards = (characterToUpdate: Character, newLevelReached: number) => {
    const levelThresholds = levelingData.levels;
    let rewardsForLevel: string[] = [];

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

    if (characterToUpdate.species) {
        const baseGrowthGain = characterToUpdate.growthGain || 0;
        const modifierGrowthGain = characterToUpdate.modifiers?.levelStats?.growthGain?.amount || 0;
        let totalGrowthGain = baseGrowthGain + modifierGrowthGain;

        if (newLevelReached >= 21 && newLevelReached % 2 === 0) {
            totalGrowthGain = Math.max(1, Math.floor(totalGrowthGain / 2));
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

export const processXpGain = (character: Character): Character => {
    const updatedCharacter = JSON.parse(JSON.stringify(character));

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

            applyLevelUpRewards(updatedCharacter, currentLevel);

            logger.debug(`Leveled up from ${previousLevel} to ${currentLevel}. XP remaining: ${currentXp}`);


        } else {
            break;
        }
    }

    updatedCharacter.level = currentLevel;
    updatedCharacter.xp = currentXp;

    if (updatedCharacter.wordsNum > updatedCharacter.words.length) {
        while (updatedCharacter.words.length < updatedCharacter.wordsNum) {
            updatedCharacter.words.push("");
        }
    }


    return updatedCharacter;
};

export const increaseStat = (character: Character, stat: LevelStatKeys): Character => {
    const updatedCharacter = JSON.parse(JSON.stringify(character));

    if (typeof updatedCharacter[stat] !== 'number') {
        logger.error(`Stat ${stat} is not a valid numerical stat`);
        return updatedCharacter;
    }

    const statModifier = character.modifiers?.levelStats?.[stat as keyof typeof character.modifiers.levelStats]?.cost || 0;

    if (updatedCharacter.growth <= statModifier) {
        logger.debug("Not enough growth points");
        return updatedCharacter;
    }

    let statAmount = 1;

    updatedCharacter.growth -= statModifier;

    if (stat === 'maxHealth' || stat === 'maxStamina') {
        statAmount = 5;
    }

    updatedCharacter[stat] += statAmount;

    if (stat === 'maxHealth' && typeof updatedCharacter.currentHealth === 'number') {
        updatedCharacter.currentHealth += statAmount;
    }
    if (stat === 'maxStamina' && typeof updatedCharacter.currentStamina === 'number') {
        updatedCharacter.currentStamina += statAmount;
    }

    return updatedCharacter;
};
