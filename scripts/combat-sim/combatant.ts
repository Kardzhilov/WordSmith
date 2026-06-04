
import type { Character } from '../../src/types/Character.js';
import type { Monster, Attack } from '../../src/types/Monster.js';
import type { Item } from '../../src/types/Item.js';
import type { SimCombatant, SimAttack, SimSpecialAbility, Side } from './types.js';
import { parseToHit } from './dice.js';
import channelingStones from '../../src/data/channelingStones.json' with { type: 'json' };


function parseComponentIds(componentIds: string[] | undefined): {
  damage: string | undefined;
  areaOfEffect: string | undefined;
} {
  if (!componentIds || componentIds.length === 0) {
    return { damage: undefined, areaOfEffect: undefined };
  }

  let diceSides: number | undefined;
  let multiplier = 1;
  let areaOfEffect: string | undefined;

  for (const id of componentIds) {
    const diceMatch = id.match(/^damage_dice_d(\d+)$/);
    if (diceMatch) {
      diceSides = parseInt(diceMatch[1], 10);
      continue;
    }

    const multMatch = id.match(/^damage_multiplier_(\d+)x$/);
    if (multMatch) {
      multiplier = parseInt(multMatch[1], 10);
      continue;
    }

    const aoeMap: Record<string, string> = {
      damage_aoe_single:    'Single',
      damage_aoe_3targets:  '3 targets',
      damage_aoe_3m:        '3m radius',
      damage_aoe_15m:       '15m diameter',
      damage_aoe_30m:       '30m diameter',
      damage_aoe_100m:      '100m diameter',
      damage_aoe_large_city:'Large City',
    };
    if (id in aoeMap) {
      areaOfEffect = aoeMap[id];
    }
  }

  const damage = diceSides !== undefined ? `${multiplier}d${diceSides}` : undefined;
  return { damage, areaOfEffect: areaOfEffect ?? 'Single' };
}


interface ChannelingStone {
  color: string;
  modifier: number;
  minLevel: number;
  description?: string;
}

function getChannelingStoneModifier(stoneColor: string | undefined, level: number): number {
  if (!stoneColor) return 0;
  const stones = channelingStones.stones as ChannelingStone[];
  const stone = stones.find(s => s.color.toLowerCase() === stoneColor.toLowerCase());
  if (!stone || level < stone.minLevel) return 0;
  return stone.modifier;
}


function monsterAttackToSim(attack: Attack): SimAttack {
  const { modifier, autoHit } = parseToHit(attack.toHit);
  return {
    name: attack.name,
    hitModifier: modifier,
    autoHit,
    damage: attack.damage,
    cost: attack.exertion,
    target: attack.target,
    range: attack.range,
  };
}

function weaponToSimAttack(weapon: { name: string; hit?: number; damage?: string; cost?: number }): SimAttack {
  return {
    name: weapon.name,
    hitModifier: 15 + (weapon.hit ?? 0),
    autoHit: false,
    damage: weapon.damage ?? '1d4',
    cost: weapon.cost ?? 3,
    target: 'Single',
    range: 'Melee',
  };
}

function getEquippedWeapons(inventory: Item[] | undefined): SimAttack[] {
  if (!inventory) return [];
  return inventory
    .filter(item => item.isWeapon && item.worn && item.weaponStats)
    .map(item => ({
      name: item.name,
      hitModifier: 15 + (item.weaponStats!.hit ?? 0),
      autoHit: false,
      damage: item.weaponStats!.damage ?? '1d4',
      cost: 3,
      target: 'Single',
      range: 'Melee',
    }));
}


function computeCharacterDefense(character: Character): {
  baseDefense: number;
  armorDefense: number;
  shieldDefense: number;
  defense: number;
} {
  let baseDefense = character.defense;
  let armorDefense = 0;
  let shieldDefense = 0;

  const items = character.inventory ?? [];

  const equippedArmor = items.find(item => item.isArmor && item.worn && item.armorStats);
  if (equippedArmor?.armorStats) {
    const stats = equippedArmor.armorStats;
    armorDefense = stats.defense;

    if (stats.maxExistingDefense !== '*') {
      baseDefense = Math.min(baseDefense, stats.maxExistingDefense);
    }
  }

  const equippedShield = items.find(item => item.isShield && item.worn && item.shieldStats);
  if (equippedShield?.shieldStats) {
    shieldDefense = equippedShield.shieldStats.defense;
  }

  if (character.shield && shieldDefense === 0) {
    shieldDefense = 5;
  }

  const defense = baseDefense + armorDefense + shieldDefense;

  return { baseDefense, armorDefense, shieldDefense, defense };
}


export function fromCharacter(character: Character, side: Side = 'party'): SimCombatant {
  const { baseDefense, armorDefense, shieldDefense, defense } = computeCharacterDefense(character);

  const attacks: SimAttack[] = [];

  if (character.proficientWeapons) {
    for (const weapon of character.proficientWeapons) {
      attacks.push(weaponToSimAttack(weapon));
    }
  }

  attacks.push(...getEquippedWeapons(character.inventory));


  const specialAbilities: SimSpecialAbility[] = [];
  const channelingMod = getChannelingStoneModifier(character.channelingStone, character.level);

  if (character.specialCombatAbilities) {
    for (const ability of character.specialCombatAbilities) {
      const reducedCost = Math.max(0, ability.totalCost - channelingMod);
      const hitMod = (character.level - reducedCost) * 3;

      let damage = ability.damageBase;
      let aoe = ability.areaOfEffect;
      if (!damage) {
        const parsed = parseComponentIds(ability.componentIds);
        damage = parsed.damage;
        aoe = aoe ?? parsed.areaOfEffect;
      }

      specialAbilities.push({
        name: ability.name,
        totalCost: reducedCost,
        baseCost: ability.totalCost,
        hitModifier: hitMod,
        damage,
        areaOfEffect: aoe,
        duration: ability.duration ? parseInt(ability.duration, 10) || 0 : 0,
        conditions: ability.conditions ?? [],
      });
    }
  }

  return {
    name: character.name,
    side,
    sourceType: 'character',

    maxHealth: character.maxHealth,
    currentHealth: character.currentHealth,

    baseDefense,
    armorDefense,
    shieldDefense,
    defense,

    maxStamina: character.maxStamina,
    currentStamina: character.currentStamina,

    speed: character.speed,
    level: character.level,
    regenerationRate: character.regenerationRate,

    hasShield: shieldDefense > 0,

    attacks,
    specialAbilities,

    status: 'active',
    deathSaveSuccesses: 0,
    deathSaveFailures: 0,
    consecutiveFailures: 0,
    isDefending: false,
    caughtBreathLastTurn: false,
    statusEffects: [],

    restCheck: 0,
    baseRestCheck: 0,
    currentRestCheck: 0,
    monsterActions: 0,
    exhaustionIncrement: 0,
    turnsElapsed: 0,

    channelingStoneModifier: channelingMod,
  };
}


export function fromMonster(monster: Monster, side: Side = 'enemies', exhaustionIncrement = 0): SimCombatant {
  const attacks = monster.attacks.map(monsterAttackToSim);

  const syntheticStamina = 999;

  return {
    name: monster.name,
    side,
    sourceType: 'monster',

    maxHealth: monster.health,
    currentHealth: monster.health,

    baseDefense: monster.defense,
    armorDefense: 0,
    shieldDefense: 0,
    defense: monster.defense,

    maxStamina: syntheticStamina,
    currentStamina: syntheticStamina,

    speed: monster.speed,
    level: 0,
    regenerationRate: 0,

    hasShield: false,

    attacks,
    specialAbilities: [],

    status: 'active',
    deathSaveSuccesses: 0,
    deathSaveFailures: 0,
    consecutiveFailures: 0,
    isDefending: false,
    caughtBreathLastTurn: false,
    statusEffects: [],

    restCheck: monster.restCheck,
    baseRestCheck: monster.restCheck,
    currentRestCheck: monster.restCheck,
    monsterActions: monster.actions,
    exhaustionIncrement,
    turnsElapsed: 0,

    channelingStoneModifier: 0,
  };
}

export function cloneCombatant(c: SimCombatant): SimCombatant {
  return {
    ...c,
    attacks: c.attacks.map(a => ({ ...a })),
    specialAbilities: c.specialAbilities.map(a => ({ ...a })),
    statusEffects: c.statusEffects.map(e => ({ ...e })),
  };
}
