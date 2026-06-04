
const ACTION_THRESHOLDS: readonly [number, number][] = [
  [51, 6],
  [41, 5],
  [31, 4],
  [21, 3],
  [11, 2],
  [1, 1],
  [0, 0],
];

export function getActionCount(currentStamina: number): number {
  for (const [threshold, actions] of ACTION_THRESHOLDS) {
    if (currentStamina >= threshold) {
      return actions;
    }
  }
  return 0;
}

export function getCatchBreathAmount(maxStamina: number, continued: boolean): number {
  if (continued) {
    return Math.floor(maxStamina / 2);
  }
  return Math.max(3, Math.floor(maxStamina / 4));
}

export const EXHAUSTION_INCREMENT: Record<string, number> = {
  F: 40,
  E: 35,
  D: 30,
  C: 20,
  B: 15,
  A: 10,
  S: 3,
};

export const ACTION_COSTS = {
    defend: 1,
    unarmedAttack: 2,
    proficientWeapon: 3,
} as const;

export const UNARMED_ATTACK = {
  name: 'Unarmed Attack',
  hitModifier: 0,
  autoHit: false,
  damage: '1d4',
  cost: ACTION_COSTS.unarmedAttack,
  target: 'Single',
  range: 'Melee',
} as const;
