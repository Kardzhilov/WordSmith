import type { DiceRollResult } from '../types/DiceRoll';

/** Parsed representation of a dice expression. */
interface ParsedDice {
  count: number;
  sides: number;
  modifier: number;
}

/**
 * Parse a dice expression string into its components.
 *
 * Supports: "2d6+3", "1d4", "5" (plain number), "Auto", "Variable", "Instant Death".
 * Returns null for non-rollable expressions.
 */
export function parseDice(expr: string): ParsedDice | null {
  const trimmed = expr.trim();

  if (/^(auto|variable|instant death)$/i.test(trimmed)) {
    return null;
  }

  // Plain integer (no dice)
  if (/^[+-]?\d+$/.test(trimmed)) {
    return { count: 0, sides: 0, modifier: parseInt(trimmed, 10) };
  }

  // Standard dice: NdS or NdS+M or NdS-M
  const match = trimmed.match(/^(\d+)d(\d+)([+-]\d+)?$/i);
  if (!match) {
    return null;
  }

  return {
    count: parseInt(match[1], 10),
    sides: parseInt(match[2], 10),
    modifier: match[3] ? parseInt(match[3], 10) : 0,
  };
}

/**
 * Roll a single die with the given number of sides.
 * Returns a random integer from 1 to sides inclusive.
 */
function rollSingleDie(sides: number): number {
  return Math.floor(Math.random() * sides) + 1;
}

/**
 * Roll a dice expression with optional modifier overrides.
 * Returns a full breakdown of the roll including individual die results.
 *
 * @param expression - Dice expression (e.g. "2d6+3")
 * @param label - Descriptive label for this roll
 * @param extraDice - Additional dice to add (can be negative to remove)
 * @param flatBonus - Flat bonus/penalty added to the final result
 * @returns Full roll result with breakdown, or null for non-rollable expressions
 */
export function rollDiceDetailed(
  expression: string,
  label: string,
  extraDice = 0,
  flatBonus = 0,
): DiceRollResult | null {
  const parsed = parseDice(expression);
  if (!parsed) {
    return null;
  }

  const isPercentile = parsed.sides === 100;

  // For plain numbers (no dice), just apply modifiers
  if (parsed.count === 0 && parsed.sides === 0) {
    const total = parsed.modifier + flatBonus;
    return {
      expression,
      label,
      sides: 0,
      rolls: [],
      modifier: parsed.modifier,
      extraDice: 0,
      flatBonus,
      total,
      isPercentile: false,
    };
  }

  const totalDiceCount = Math.max(0, parsed.count + extraDice);
  const rolls: number[] = [];

  for (let i = 0; i < totalDiceCount; i++) {
    rolls.push(rollSingleDie(parsed.sides));
  }

  const diceSum = rolls.reduce((sum, r) => sum + r, 0);
  const total = diceSum + parsed.modifier + flatBonus;

  return {
    expression,
    label,
    sides: parsed.sides,
    rolls,
    modifier: parsed.modifier,
    extraDice,
    flatBonus,
    total,
    isPercentile,
  };
}

/**
 * Parse a toHit string from monster/attack data into a numeric modifier.
 * Handles: "+3", "-5", "1d20+4" (extracts modifier), "Auto", plain numbers.
 */
export function parseToHit(toHit: string): { modifier: number; autoHit: boolean } {
  const trimmed = toHit.trim();

  if (/^auto$/i.test(trimmed)) {
    return { modifier: 0, autoHit: true };
  }

  // "+3" or "-5" style
  if (/^[+-]\d+$/.test(trimmed)) {
    return { modifier: parseInt(trimmed, 10), autoHit: false };
  }

  // Plain number
  if (/^\d+$/.test(trimmed)) {
    return { modifier: parseInt(trimmed, 10), autoHit: false };
  }

  // "1d20+4" style — extract the modifier after the dice
  const match = trimmed.match(/\d+d\d+([+-]\d+)/i);
  if (match) {
    return { modifier: parseInt(match[1], 10), autoHit: false };
  }

  return { modifier: 0, autoHit: false };
}

/**
 * Check if a d100 roll is a critical.
 * Per game rules: 100 = critical success, 1 = critical failure.
 */
export function getCriticalStatus(result: DiceRollResult): 'success' | 'failure' | null {
  if (!result.isPercentile || result.rolls.length !== 1) {
    return null;
  }
  const roll = result.rolls[0];
  if (roll === 100) return 'success';
  if (roll === 1) return 'failure';
  return null;
}

/**
 * Format a dice expression with modifiers for display.
 * E.g. "2d6+3" with extraDice=1, flatBonus=2 => "3d6+3 (+2 bonus)"
 */
export function formatRollSummary(result: DiceRollResult): string {
  const { sides, rolls, modifier, flatBonus } = result;

  if (sides === 0) {
    const total = modifier + flatBonus;
    return `${total}`;
  }

  let diceStr = `${rolls.length}d${sides}`;
  const totalMod = modifier + flatBonus;

  if (totalMod > 0) {
    diceStr += `+${totalMod}`;
  } else if (totalMod < 0) {
    diceStr += `${totalMod}`;
  }

  return diceStr;
}
