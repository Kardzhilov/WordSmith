import { Monster, getMonsterThreatLevel } from '../types/Monster';
import logger from './logger';

export type MonsterData = Monster;

export const createMonsterWithThreat = (data: MonsterData): Monster & { threatLevel: number } => {
    const threatLevel = getMonsterThreatLevel(data);

    return {
        ...data,
        threatLevel
    };
};

export const createMonstersWithThreat = (dataArray: MonsterData[]): (Monster & { threatLevel: number })[] => {
    return dataArray.map(createMonsterWithThreat);
};

export const demonstrateThreatCalculation = () => {
    const goblinData: MonsterData = {
        name: "Goblin",
        description: "A small, cunning humanoid creature...",
        health: 15,
        defense: 4,
        actions: 3,
        speed: 6,
        movement_types: ["Land", "Climb"],
        attacks: [
            {
                name: "Rusty Dagger",
                toHit: "+3",
                damage: "1d4+2",
                range: "Melee",
                target: "Single",
                exertion: 1
            },
            {
                name: "Sling Stone",
                toHit: "+4",
                damage: "1d4+1",
                range: "60 feet",
                target: "Single",
                exertion: 1
            },
            {
                name: "Dirty Fighting",
                toHit: "+2",
                damage: "1d6+1",
                range: "Melee",
                target: "Single",
                exertion: 2
            }
        ],
        specialAbilities: [
            "Pack Tactics: Advantage when attacking with allies nearby",
            "Nimble Escape: Can disengage as a free action",
            "Darkvision: Can see in darkness up to 60 feet",
            "Sneaky: Advantage on stealth checks in dim light"
        ],
        restCheck: 10,
        immunities: [],
        relations: [
            "Lives in tribes with other goblins",
            "Hostile to most other races"
        ],
        size: "Small",
        type: ["Humanoid", "Goblinoid"],
        rank: "E",
        attitude: "Hostile"
    };

    const monsterWithThreat = createMonsterWithThreat(goblinData);
    const threatLevel = getMonsterThreatLevel(goblinData);
    logger.debug(`${monsterWithThreat.name} threat level: ${threatLevel}`);

    return monsterWithThreat;
};

export const getRestIncrementByRank = (rank: string): number => {
    switch (rank.toUpperCase()) {
        case 'F': return 40;
        case 'E': return 35;
        case 'D': return 30;
        case 'C': return 20;
        case 'B': return 15;
        case 'A': return 10;
        case 'S': return 3;
        default: return 25; // Default to C rank
    }
};

export const initializeMonsterRestValues = (baseRestCheck: number): { baseRestCheck: number; currentRestCheck: number } => {
    return {
        baseRestCheck,
        currentRestCheck: baseRestCheck
    };
};

export const incrementMonsterRest = (currentRestCheck: number, rank: string): number => {
    const increment = getRestIncrementByRank(rank);
    return currentRestCheck + increment;
};

export const resetMonsterRest = (baseRestCheck: number): number => {
    return baseRestCheck;
};
