/**
 * Stamina and action economy for the combat simulation.
 *
 * Implements the action-count table from src/data/combat/actionCount.json
 * and the catch-your-breath recovery rules.
 *
 * @module actions
 */

// Action count breakpoints from actionCount.json:
// 0 stam → 0, 1-10 → 1, 11-20 → 2, 21-30 → 3, 31-40 → 4, 41-50 → 5, 51+ → 6
const ACTION_THRESHOLDS: readonly [number, number][] = [
  [51, 6],
  [41, 5],
  [31, 4],
  [21, 3],
  [11, 2],
  [1, 1],
  [0, 0],
];

/**
 * Determine how many actions a combatant gets this turn based on current stamina.
 *
 * Follows the table in actionCount.json:
 * - 0 stamina → 0 actions
 * - 1–10 → 1 action
 * - 11–20 → 2 actions
 * - 21–30 → 3 actions
 * - 31–40 → 4 actions
 * - 41–50 → 5 actions
 * - 51+ → 6 actions
 *
 * @param currentStamina - The combatant's current stamina
 * @returns Number of actions available this turn
 */
export function getActionCount(currentStamina: number): number {
  for (const [threshold, actions] of ACTION_THRESHOLDS) {
    if (currentStamina >= threshold) {
      return actions;
    }
  }
  return 0;
}

/**
 * Calculate how much stamina is recovered when catching breath.
 *
 * - Normal: 1/4 of max stamina (minimum 3)
 * - Continued (previous turn was also catch-your-breath): 1/2 of max stamina
 *
 * @param maxStamina - The combatant's maximum stamina
 * @param continued - Whether the previous turn was also catch-your-breath
 * @returns Amount of stamina recovered
 */
export function getCatchBreathAmount(maxStamina: number, continued: boolean): number {
  if (continued) {
    return Math.floor(maxStamina / 2);
  }
  return Math.max(3, Math.floor(maxStamina / 4));
}

/**
 * Rank-based exhaustion increment per turn for monsters.
 * Each turn after the first, the monster's accumulated rest check increases by this amount.
 * A d100 roll > accumulated value forces the monster to skip its turn (rest).
 */
export const EXHAUSTION_INCREMENT: Record<string, number> = {
  F: 40,
  E: 35,
  D: 30,
  C: 20,
  B: 15,
  A: 10,
  S: 3,
};

/** Stamina costs for standard actions. */
export const ACTION_COSTS = {
  /** Defend action costs 1 stamina. Grants +10 defence or 2× shield defence for 1 turn. */
  defend: 1,
  /** Unarmed attack costs 2 stamina. d100+0 vs defence, 1d4 damage. */
  unarmedAttack: 2,
  /** Default proficient weapon attack costs 3 stamina unless overridden by weapon. */
  proficientWeapon: 3,
} as const;

/** The unarmed attack template used when a combatant has no weapons. */
export const UNARMED_ATTACK = {
  name: 'Unarmed Attack',
  hitModifier: 0,
  autoHit: false,
  damage: '1d4',
  cost: ACTION_COSTS.unarmedAttack,
  target: 'Single',
  range: 'Melee',
} as const;
