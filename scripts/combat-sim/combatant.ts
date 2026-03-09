/**
 * Converts Character and Monster data into the unified SimCombatant format
 * used by the battle simulation engine.
 *
 * Characters are more complex — their defence is computed from base stats,
 * equipped armor (with its cap on existing defence), and shield bonuses.
 * Monsters map almost directly.
 *
 * @module combatant
 */

import type { Character } from '../../src/types/Character.js';
import type { Monster, Attack } from '../../src/types/Monster.js';
import type { Item } from '../../src/types/Item.js';
import type { SimCombatant, SimAttack, SimSpecialAbility, Side } from './types.js';
import { parseToHit } from './dice.js';
import channelingStones from '../../src/data/channelingStones.json' with { type: 'json' };

// ---------------------------------------------------------------------------
// Special ability component ID parsing
// ---------------------------------------------------------------------------

/**
 * Parse a special ability's `componentIds` array into a damage expression
 * and area-of-effect string.
 *
 * Real character exports from the webapp store abilities as component IDs
 * (e.g. ["damage_dice_d6","damage_multiplier_2x","damage_aoe_3targets"])
 * rather than a pre-computed `damageBase` string. This function derives
 * the rollable damage expression from those IDs.
 *
 * @param componentIds - Array of component ID strings from the ability
 * @returns Derived damage string (e.g. "2d6") and areaOfEffect label
 */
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
    // damage_dice_d4, damage_dice_d6, etc.
    const diceMatch = id.match(/^damage_dice_d(\d+)$/);
    if (diceMatch) {
      diceSides = parseInt(diceMatch[1], 10);
      continue;
    }

    // damage_multiplier_2x, damage_multiplier_4x, etc.
    const multMatch = id.match(/^damage_multiplier_(\d+)x$/);
    if (multMatch) {
      multiplier = parseInt(multMatch[1], 10);
      continue;
    }

    // AoE: map component IDs to human-readable labels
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

// ---------------------------------------------------------------------------
// Channeling stone lookup
// ---------------------------------------------------------------------------

interface ChannelingStone {
  color: string;
  modifier: number;
  minLevel: number;
  description?: string;
}

/**
 * Look up the stamina cost reduction from a character's channeling stone.
 *
 * @param stoneColor - The color name of the stone (e.g. "Red", "Blue")
 * @param level - Character level, used to validate stone eligibility
 * @returns The stamina cost reduction (positive number to subtract from cost)
 */
function getChannelingStoneModifier(stoneColor: string | undefined, level: number): number {
  if (!stoneColor) return 0;
  const stones = channelingStones.stones as ChannelingStone[];
  const stone = stones.find(s => s.color.toLowerCase() === stoneColor.toLowerCase());
  if (!stone || level < stone.minLevel) return 0;
  return stone.modifier;
}

// ---------------------------------------------------------------------------
// Attack conversion
// ---------------------------------------------------------------------------

/**
 * Convert a Monster Attack into a SimAttack.
 *
 * @param attack - Monster attack definition
 * @returns Unified SimAttack for simulation
 */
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

/**
 * Convert a character's proficient weapon into a SimAttack.
 * Proficient weapons use d100 + 15 + weapon hit bonus vs defence.
 *
 * @param weapon - Weapon from character's proficientWeapons or inventory
 * @returns SimAttack for the weapon
 */
function weaponToSimAttack(weapon: { name: string; hit?: number; damage?: string; cost?: number }): SimAttack {
  return {
    name: weapon.name,
    // Proficient weapon attack: d100 + 15 + weapon hit bonus
    hitModifier: 15 + (weapon.hit ?? 0),
    autoHit: false,
    damage: weapon.damage ?? '1d4',
    cost: weapon.cost ?? 3,
    target: 'Single',
    range: 'Melee',
  };
}

/**
 * Extract weapon-type items from a character's inventory that are currently worn/equipped.
 *
 * @param inventory - Character's inventory
 * @returns Array of equipped weapon items
 */
function getEquippedWeapons(inventory: Item[] | undefined): SimAttack[] {
  if (!inventory) return [];
  return inventory
    .filter(item => item.isWeapon && item.worn && item.weaponStats)
    .map(item => ({
      name: item.name,
      // Equipped inventory weapons are proficient (d100 + 15 + hit)
      hitModifier: 15 + (item.weaponStats!.hit ?? 0),
      autoHit: false,
      damage: item.weaponStats!.damage ?? '1d4',
      cost: 3,
      target: 'Single',
      range: 'Melee',
    }));
}

// ---------------------------------------------------------------------------
// Defence computation
// ---------------------------------------------------------------------------

/**
 * Compute a character's effective defence from base stats, armor, and shield.
 *
 * Armor rules:
 * - Light armor: adds defense_bonus on top of full base defence
 * - Medium armor: adds defense_bonus but caps the base defence contribution
 * - Heavy armor: replaces base defence entirely (maxExistingDefense = 0)
 * - "*" means no cap on existing defence
 *
 * @returns Object with baseDefense, armorDefense, shieldDefense, and total defense
 */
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

  // Find best equipped armor
  const equippedArmor = items.find(item => item.isArmor && item.worn && item.armorStats);
  if (equippedArmor?.armorStats) {
    const stats = equippedArmor.armorStats;
    armorDefense = stats.defense;

    // Apply the cap on existing defence
    if (stats.maxExistingDefense !== '*') {
      baseDefense = Math.min(baseDefense, stats.maxExistingDefense);
    }
  }

  // Find best equipped shield
  const equippedShield = items.find(item => item.isShield && item.worn && item.shieldStats);
  if (equippedShield?.shieldStats) {
    shieldDefense = equippedShield.shieldStats.defense;
  }

  // Also handle the character.shield boolean (legacy) — if true but no shield item found, add small default
  if (character.shield && shieldDefense === 0) {
    shieldDefense = 5;
  }

  const defense = baseDefense + armorDefense + shieldDefense;

  return { baseDefense, armorDefense, shieldDefense, defense };
}

// ---------------------------------------------------------------------------
// Character → SimCombatant
// ---------------------------------------------------------------------------

/**
 * Convert a Character JSON object into a SimCombatant for battle simulation.
 *
 * @param character - The character data loaded from JSON
 * @param side - Which side this character fights on (default: 'party')
 * @returns A fresh SimCombatant ready for battle
 */
export function fromCharacter(character: Character, side: Side = 'party'): SimCombatant {
  const { baseDefense, armorDefense, shieldDefense, defense } = computeCharacterDefense(character);

  // Build attacks from proficient weapons + equipped inventory weapons
  const attacks: SimAttack[] = [];

  if (character.proficientWeapons) {
    for (const weapon of character.proficientWeapons) {
      attacks.push(weaponToSimAttack(weapon));
    }
  }

  attacks.push(...getEquippedWeapons(character.inventory));

  // If no weapons at all, they'll rely on unarmed attacks (handled by the AI)

  // Build special abilities
  const specialAbilities: SimSpecialAbility[] = [];
  const channelingMod = getChannelingStoneModifier(character.channelingStone, character.level);

  if (character.specialCombatAbilities) {
    for (const ability of character.specialCombatAbilities) {
      const reducedCost = Math.max(0, ability.totalCost - channelingMod);
      const hitMod = (character.level - reducedCost) * 3;

      // Real webapp exports store damage as componentIds; hand-crafted files may
      // use damageBase directly. Fall back to parsing componentIds when needed.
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

    // Characters don't use restCheck — use regenerationRate for death saves
    restCheck: 0,
    baseRestCheck: 0,
    currentRestCheck: 0,
    monsterActions: 0,
    exhaustionIncrement: 0,
    turnsElapsed: 0,

    channelingStoneModifier: channelingMod,
  };
}

// ---------------------------------------------------------------------------
// Monster → SimCombatant
// ---------------------------------------------------------------------------

/**
 * Convert a Monster JSON object into a SimCombatant for battle simulation.
 *
 * Monsters don't have stamina in the traditional sense — they use actions
 * directly. We model their stamina as actions × 10 so the action-count
 * table returns a reasonable number (51+ stamina → 6 actions).
 *
 * @param monster - The monster data loaded from JSON
 * @param side - Which side this monster fights on (default: 'enemies')
 * @returns A fresh SimCombatant ready for battle
 */
export function fromMonster(monster: Monster, side: Side = 'enemies', exhaustionIncrement = 0): SimCombatant {
  const attacks = monster.attacks.map(monsterAttackToSim);

  // Monsters use fixed actions per turn — no stamina-derived action count.
  // Stamina is set high so attack costs don't accidentally starve them;
  // the exhaustion d100 roll is what gates their turns, not stamina depletion.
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

/**
 * Deep-clone a SimCombatant so each battle gets a fresh instance.
 *
 * @param c - The combatant to clone
 * @returns A structurally independent copy
 */
export function cloneCombatant(c: SimCombatant): SimCombatant {
  return {
    ...c,
    attacks: c.attacks.map(a => ({ ...a })),
    specialAbilities: c.specialAbilities.map(a => ({ ...a })),
    statusEffects: c.statusEffects.map(e => ({ ...e })),
  };
}
