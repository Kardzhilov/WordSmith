/**
 * Dice expression parser and roller for the combat simulation.
 *
 * Supports expressions like "1d4", "2d6+3", "1d8-1", "10d20+50",
 * plain numbers like "5", and the special value "Auto" (auto-hit).
 *
 * @module dice
 */

/** Parsed representation of a dice expression. */
interface ParsedDice {
  count: number;
  sides: number;
  modifier: number;
}

/**
 * Parse a dice expression string into its components.
 *
 * @param expr - Dice expression (e.g. "2d6+3", "1d4", "5", "Auto")
 * @returns Parsed dice components, or null if the expression is "Auto", "Variable", "Instant Death", or unparseable damage
 */
export function parseDice(expr: string): ParsedDice | null {
  const trimmed = expr.trim();

  // Special values that aren't rollable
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
 *
 * @param sides - Number of sides (e.g. 6 for a d6)
 * @returns Random integer from 1 to sides inclusive
 */
function rollSingleDie(sides: number): number {
  return Math.floor(Math.random() * sides) + 1;
}

/**
 * Roll a dice expression and return the total.
 *
 * @param expr - Dice expression (e.g. "2d6+3")
 * @returns The rolled total, minimum 0. Returns 0 for unparseable expressions.
 */
export function rollDice(expr: string): number {
  const parsed = parseDice(expr);
  if (!parsed) {
    return 0;
  }

  let total = parsed.modifier;
  for (let i = 0; i < parsed.count; i++) {
    total += rollSingleDie(parsed.sides);
  }

  return Math.max(0, total);
}

/**
 * Calculate the average (expected value) of a dice expression.
 * Useful for AI decision-making without randomness.
 *
 * @param expr - Dice expression (e.g. "2d6+3")
 * @returns The expected average value, or 0 for unparseable expressions
 */
export function averageDice(expr: string): number {
  const parsed = parseDice(expr);
  if (!parsed) {
    return 0;
  }

  const avgPerDie = (parsed.sides + 1) / 2;
  return parsed.count * avgPerDie + parsed.modifier;
}

/**
 * Roll a d100 (1–100).
 *
 * @returns Random integer from 1 to 100 inclusive
 */
export function rollD100(): number {
  return rollSingleDie(100);
}

/**
 * Roll a d10 (1–10). Used for death saves.
 *
 * @returns Random integer from 1 to 10 inclusive
 */
export function rollD10(): number {
  return rollSingleDie(10);
}

/**
 * Parse a toHit string from monster data into a numeric modifier.
 *
 * Handles formats: "+3", "-5", "1d20+4" (extracts the modifier), "Auto", plain numbers.
 *
 * @param toHit - The toHit string from a monster attack
 * @returns Object with modifier number and whether it auto-hits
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

  // "1d20" with no modifier
  if (/^\d+d\d+$/i.test(trimmed)) {
    return { modifier: 0, autoHit: false };
  }

  // Fallback
  return { modifier: 0, autoHit: false };
}
