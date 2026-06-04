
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

export function averageDice(expr: string): number {
  const parsed = parseDice(expr);
  if (!parsed) {
    return 0;
  }

  const avgPerDie = (parsed.sides + 1) / 2;
  return parsed.count * avgPerDie + parsed.modifier;
}

export function rollD100(): number {
  return rollSingleDie(100);
}

export function rollD10(): number {
  return rollSingleDie(10);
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

  if (/^\d+d\d+$/i.test(trimmed)) {
    return { modifier: 0, autoHit: false };
  }

  return { modifier: 0, autoHit: false };
}
