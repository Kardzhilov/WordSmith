import type { DiceRollResult } from '../types/DiceRoll';


interface ParsedDice {
  count: number;
  sides: number;
  modifier: number;
}


export function parseDice(expr: string): ParsedDice | null {
  const trimmed = expr.trim();

  if (/^(auto|variable|instant death)$/i.test(trimmed)) {
    return null;
  }

  if (/^[+-]?\d+$/.test(trimmed)) {
    return { count: 0, sides: 0, modifier: parseInt(trimmed, 10) };
  }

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


function rollSingleDie(sides: number): number {
  return Math.floor(Math.random() * sides) + 1;
}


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


export function parseToHit(toHit: string): { modifier: number; autoHit: boolean } {
  const trimmed = toHit.trim();

  if (/^auto$/i.test(trimmed)) {
    return { modifier: 0, autoHit: true };
  }

  if (/^[+-]\d+$/.test(trimmed)) {
    return { modifier: parseInt(trimmed, 10), autoHit: false };
  }

  if (/^\d+$/.test(trimmed)) {
    return { modifier: parseInt(trimmed, 10), autoHit: false };
  }

  const match = trimmed.match(/\d+d\d+([+-]\d+)/i);
  if (match) {
    return { modifier: parseInt(match[1], 10), autoHit: false };
  }

  return { modifier: 0, autoHit: false };
}


export function getCriticalStatus(result: DiceRollResult): 'success' | 'failure' | null {
  if (!result.isPercentile || result.rolls.length !== 1) {
    return null;
  }
  const roll = result.rolls[0];
  if (roll === 100) return 'success';
  if (roll === 1) return 'failure';
  return null;
}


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
