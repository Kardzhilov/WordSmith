import { Character } from '../types/Character';

export interface FinalStats {
    maxHealth: number;
    defense: number;
    regenerationRate: number;
    maxStamina: number;
    speed: number;
}

export const calculateFinalStats = (character: Character): FinalStats => {
    const baseStats = {
        maxHealth: character.maxHealth + (character.modifiers?.maxHealth || 0),
        defense: character.defense + (character.modifiers?.defense || 0),
        regenerationRate: character.regenerationRate + (character.modifiers?.regenerationRate || 0),
        maxStamina: character.maxStamina + (character.modifiers?.maxStamina || 0),
        speed: character.speed + (character.modifiers?.speed || 0),
    };

    // Calculate armor effects
    const wornArmor = (character.inventory || []).find(item => 
        item.worn && item.isArmor && item.armorStats
    );

    if (wornArmor && wornArmor.armorStats) {
        const armorStats = wornArmor.armorStats;
        
        if (armorStats.type === 'light') {
            // Light armor: Add defense bonus to existing defense (max_existing_defense is "*")
            baseStats.defense += armorStats.defense;
        } else if (armorStats.type === 'medium') {
            // Medium armor: Cap existing defense, then add armor defense
            const maxExisting = typeof armorStats.maxExistingDefense === 'number' 
                ? armorStats.maxExistingDefense 
                : baseStats.defense;
            const cappedExisting = Math.min(baseStats.defense, maxExisting);
            baseStats.defense = cappedExisting + armorStats.defense;
        } else if (armorStats.type === 'heavy') {
            // Heavy armor: Replace defense with armor defense (max_existing_defense is usually 0)
            const maxExisting = typeof armorStats.maxExistingDefense === 'number' 
                ? armorStats.maxExistingDefense 
                : 0;
            const cappedExisting = Math.min(baseStats.defense, maxExisting);
            baseStats.defense = cappedExisting + armorStats.defense;
        }
    }

    // Add shield defense
    const wornShield = (character.inventory || []).find(item => 
        item.worn && item.isShield && item.shieldStats
    );

    if (wornShield && wornShield.shieldStats) {
        baseStats.defense += wornShield.shieldStats.defense;
    }

    return baseStats;
};

export const updateCharacterShieldStatus = (character: Character): Character => {
    const hasWornShield = (character.inventory || []).some(item => 
        item.worn && item.isShield
    );
    
    return {
        ...character,
        shield: hasWornShield
    };
};

export const updateProficientWeapons = (character: Character): Character => {
    const wornWeapons = (character.inventory || [])
        .filter(item => item.worn && item.isWeapon && item.weaponStats)
        .map(item => ({
            name: item.name,
            hit: item.weaponStats!.hit,
            damage: item.weaponStats!.damage,
            description: item.weaponStats!.description || item.description
        }));

    // Get existing proficient weapons that aren't from worn items
    const existingProficientWeapons = (character.proficientWeapons || [])
        .filter(weapon => !wornWeapons.some(worn => worn.name === weapon.name));

    return {
        ...character,
        proficientWeapons: [...existingProficientWeapons, ...wornWeapons]
    };
};

export const getShieldDefenseBonus = (character: Character): number => {
    const wornShield = (character.inventory || []).find(item => 
        item.worn && item.isShield && item.shieldStats
    );
    
    return wornShield && wornShield.shieldStats ? wornShield.shieldStats.defense : 0;
};
