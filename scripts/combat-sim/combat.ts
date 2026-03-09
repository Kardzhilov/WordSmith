/**
 * Combat resolution: hit checks, damage application, death saves, and
 * special ability resolution.
 *
 * Implements the core d100-based combat rules from the TTRPG system:
 * - d100 + hit modifier >= target defence → hit
 * - Damage applied to health (or stamina with overflow)
 * - Unconsciousness at 0 HP, death saves via d10 vs regeneration rate
 * - Monster rest-check system with incrementing difficulty
 *
 * @module combat
 */

import type { SimCombatant, SimAttack, SimSpecialAbility } from './types.js';
import { rollD100, rollD10, rollDice } from './dice.js';

// ---------------------------------------------------------------------------
// Attack result types
// ---------------------------------------------------------------------------

export interface AttackOutcome {
  hit: boolean;
  roll: number;
  targetDefense: number;
  damageDealt: number;
  targetKnockedOut: boolean;
  targetKilled: boolean;
}

// ---------------------------------------------------------------------------
// Hit resolution
// ---------------------------------------------------------------------------

/**
 * Resolve a standard attack against a target.
 *
 * Roll d100 + attack.hitModifier vs target's effective defence.
 * If the target is defending, their defence is boosted:
 * - +10 normally, or double their shield defence if they have a shield.
 *
 * @param attacker - The combatant making the attack
 * @param target - The combatant being attacked
 * @param attack - The attack being used
 * @returns Outcome including whether it hit, roll details, and damage dealt
 */
export function resolveAttack(
  _attacker: SimCombatant,
  target: SimCombatant,
  attack: SimAttack
): AttackOutcome {
  const effectiveDefense = getEffectiveDefense(target);

  let hit: boolean;
  let roll: number;

  if (attack.autoHit) {
    hit = true;
    roll = 100; // Symbolic — auto-hits bypass the roll
  } else {
    roll = rollD100() + attack.hitModifier;
    hit = roll >= effectiveDefense;
  }

  let damageDealt = 0;
  let targetKnockedOut = false;
  let targetKilled = false;

  if (hit) {
    damageDealt = rollDice(attack.damage);
    const result = applyDamage(target, damageDealt);
    targetKnockedOut = result.knockedOut;
    targetKilled = result.killed;
  }

  return { hit, roll, targetDefense: effectiveDefense, damageDealt, targetKnockedOut, targetKilled };
}

/**
 * Resolve a special combat ability against one or more targets.
 *
 * Hit modifier = (level - totalCost) * 3, rolled on d100 vs target defence.
 * Damage uses the ability's damageBase expression.
 *
 * @param attacker - The combatant using the ability
 * @param targets - Array of target combatants (for AoE)
 * @param ability - The special ability being used
 * @returns Array of outcomes, one per target
 */
export function resolveSpecialAbility(
  attacker: SimCombatant,
  targets: SimCombatant[],
  ability: SimSpecialAbility
): AttackOutcome[] {
  const outcomes: AttackOutcome[] = [];

  for (const target of targets) {
    const effectiveDefense = getEffectiveDefense(target);
    const roll = rollD100() + ability.hitModifier;
    const hit = roll >= effectiveDefense;

    let damageDealt = 0;
    let targetKnockedOut = false;
    let targetKilled = false;

    if (hit) {
      if (ability.damage) {
        damageDealt = rollDice(ability.damage);
      }
      const result = applyDamage(target, damageDealt);
      targetKnockedOut = result.knockedOut;
      targetKilled = result.killed;

      // Apply status effects
      if (ability.conditions.length > 0 && ability.duration > 0) {
        for (const condition of ability.conditions) {
          target.statusEffects.push({
            name: condition,
            remainingRounds: ability.duration,
          });
        }
      }
    }

    outcomes.push({ hit, roll, targetDefense: effectiveDefense, damageDealt, targetKnockedOut, targetKilled });
  }

  // Deduct stamina cost from attacker
  attacker.currentStamina = Math.max(0, attacker.currentStamina - ability.totalCost);

  return outcomes;
}

// ---------------------------------------------------------------------------
// Defence helpers
// ---------------------------------------------------------------------------

/**
 * Get a target's effective defence, accounting for the Defend action and
 * status effects like Weakness or Lower Defense.
 *
 * @param target - The combatant whose defence to compute
 * @returns Effective defence value
 */
function getEffectiveDefense(target: SimCombatant): number {
  let defense = target.defense;

  // Defend action bonus
  if (target.isDefending) {
    if (target.hasShield) {
      defense += target.shieldDefense * 2;
    } else {
      defense += 10;
    }
  }

  // Weakness effect: -10 defence
  if (target.statusEffects.some(e => e.name.toLowerCase() === 'weakness')) {
    defense -= 10;
  }

  // Lower Defense effect: -15 defence
  if (target.statusEffects.some(e => e.name.toLowerCase() === 'lower defense')) {
    defense -= 15;
  }

  return Math.max(0, defense);
}

// ---------------------------------------------------------------------------
// Damage application
// ---------------------------------------------------------------------------

/**
 * Apply damage to a target combatant's health.
 *
 * If the target is already unconscious, any further damage kills them.
 * If health drops to 0, the target becomes unconscious.
 *
 * @param target - The combatant taking damage
 * @param amount - Amount of damage to apply
 * @returns Whether the target was knocked out or killed by this damage
 */
export function applyDamage(
  target: SimCombatant,
  amount: number
): { knockedOut: boolean; killed: boolean } {
  if (amount <= 0) {
    return { knockedOut: false, killed: false };
  }

  // Damage to unconscious → death
  if (target.status === 'unconscious' || target.status === 'stable') {
    target.status = 'dead';
    target.currentHealth = 0;
    return { knockedOut: false, killed: true };
  }

  target.currentHealth = Math.max(0, target.currentHealth - amount);

  if (target.currentHealth <= 0) {
    target.currentHealth = 0;
    // Monsters die instantly; characters fall unconscious and make death saves
    if (target.sourceType === 'monster') {
      target.status = 'dead';
      return { knockedOut: false, killed: true };
    }
    target.status = 'unconscious';
    target.deathSaveSuccesses = 0;
    target.deathSaveFailures = 0;
    target.consecutiveFailures = 0;
    return { knockedOut: true, killed: false };
  }

  return { knockedOut: false, killed: false };
}

// ---------------------------------------------------------------------------
// Death saves
// ---------------------------------------------------------------------------

/**
 * Perform a death save for an unconscious combatant.
 *
 * Characters: roll d10 ≤ regenerationRate → success (stable after 1st, conscious after 2 more).
 * Monsters: roll d10 ≤ currentRestCheck → success (same pattern). RestCheck increments on failure.
 *
 * 10 consecutive failures → death.
 *
 * @param combatant - The unconscious (or stable) combatant
 * @returns Description of what happened for logging
 */
export function performDeathSave(combatant: SimCombatant): string {
  if (combatant.status !== 'unconscious' && combatant.status !== 'stable') {
    return `${combatant.name} is not unconscious`;
  }

  const roll = rollD10();
  const threshold = combatant.sourceType === 'monster'
    ? combatant.currentRestCheck
    : combatant.regenerationRate;

  const success = roll <= threshold;

  if (success) {
    combatant.consecutiveFailures = 0;
    combatant.deathSaveSuccesses++;

    if (combatant.status === 'unconscious') {
      // First success → stable
      combatant.status = 'stable';
      return `${combatant.name} rolled ${roll} vs ${threshold} — stabilized`;
    }

    // Already stable — need 2 more successes to regain consciousness
    if (combatant.deathSaveSuccesses >= 3) {
      combatant.status = 'active';
      combatant.currentHealth = 1;
      combatant.currentStamina = Math.max(1, Math.floor(combatant.maxStamina / 4));
      combatant.deathSaveSuccesses = 0;
      combatant.deathSaveFailures = 0;
      return `${combatant.name} rolled ${roll} vs ${threshold} — regained consciousness (1 HP, ${combatant.currentStamina} stamina)`;
    }

    return `${combatant.name} rolled ${roll} vs ${threshold} — success (${combatant.deathSaveSuccesses}/3)`;
  }

  // Failure
  combatant.deathSaveFailures++;
  combatant.consecutiveFailures++;

  // Monster rest check gets harder on failure
  if (combatant.sourceType === 'monster') {
    combatant.currentRestCheck = Math.max(1, combatant.currentRestCheck - 1);
  }

  // 10 consecutive failures → death
  if (combatant.consecutiveFailures >= 10) {
    combatant.status = 'dead';
    return `${combatant.name} rolled ${roll} vs ${threshold} — 10 consecutive failures, DEAD`;
  }

  return `${combatant.name} rolled ${roll} vs ${threshold} — failure (${combatant.consecutiveFailures}/10 consecutive)`;
}

// ---------------------------------------------------------------------------
// Status effect tick
// ---------------------------------------------------------------------------

/**
 * Tick down status effect durations at end of a combatant's turn.
 * Removes expired effects.
 *
 * @param combatant - The combatant whose effects to tick
 */
export function tickStatusEffects(combatant: SimCombatant): void {
  combatant.statusEffects = combatant.statusEffects.filter(effect => {
    if (effect.remainingRounds === -1) return true; // Indefinite
    effect.remainingRounds--;
    return effect.remainingRounds > 0;
  });
}

/**
 * Check if a combatant is incapacitated by a status effect (stunned, sleeping, etc.)
 * and cannot take actions this turn.
 *
 * @param combatant - The combatant to check
 * @returns true if the combatant cannot act
 */
export function isIncapacitated(combatant: SimCombatant): boolean {
  const incapacitatingEffects = ['stun', 'sleep', 'immobilize', 'frightened'];
  return combatant.statusEffects.some(e =>
    incapacitatingEffects.includes(e.name.toLowerCase())
  );
}
