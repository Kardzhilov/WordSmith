import { describe, it, expect } from 'vitest';
import {
  getActionCount,
  getCatchBreathAmount,
  ACTION_COSTS,
  EXHAUSTION_INCREMENT,
  UNARMED_ATTACK,
} from './actions.js';

describe('combat-sim/actions.getActionCount', () => {
  it.each([
    [0, 0],
    [1, 1], [10, 1],
    [11, 2], [20, 2],
    [21, 3], [30, 3],
    [31, 4], [40, 4],
    [41, 5], [50, 5],
    [51, 6], [200, 6],
  ])('stamina %i → %i actions', (stamina, expected) => {
    expect(getActionCount(stamina)).toBe(expected);
  });

  it('returns 0 for negative stamina', () => {
    expect(getActionCount(-5)).toBe(0);
  });
});

describe('combat-sim/actions.getCatchBreathAmount', () => {
  it('halves max when continued=true', () => {
    expect(getCatchBreathAmount(20, true)).toBe(10);
  });
  it('uses max/4 when continued=false, with a floor of 3', () => {
    expect(getCatchBreathAmount(40, false)).toBe(10);
    expect(getCatchBreathAmount(8, false)).toBe(3);
    expect(getCatchBreathAmount(0, false)).toBe(3);
  });
});

describe('combat-sim/actions constants', () => {
  it('ACTION_COSTS lock in defend / unarmed / weapon costs', () => {
    expect(ACTION_COSTS).toEqual({ defend: 1, unarmedAttack: 2, proficientWeapon: 3 });
  });

  it('EXHAUSTION_INCREMENT covers ranks F→S in descending magnitude', () => {
    expect(EXHAUSTION_INCREMENT.F).toBeGreaterThan(EXHAUSTION_INCREMENT.E);
    expect(EXHAUSTION_INCREMENT.E).toBeGreaterThan(EXHAUSTION_INCREMENT.D);
    expect(EXHAUSTION_INCREMENT.D).toBeGreaterThan(EXHAUSTION_INCREMENT.C);
    expect(EXHAUSTION_INCREMENT.C).toBeGreaterThan(EXHAUSTION_INCREMENT.B);
    expect(EXHAUSTION_INCREMENT.B).toBeGreaterThan(EXHAUSTION_INCREMENT.A);
    expect(EXHAUSTION_INCREMENT.A).toBeGreaterThan(EXHAUSTION_INCREMENT.S);
  });

  it('UNARMED_ATTACK has the documented defaults', () => {
    expect(UNARMED_ATTACK.name).toBe('Unarmed Attack');
    expect(UNARMED_ATTACK.damage).toBe('1d4');
    expect(UNARMED_ATTACK.cost).toBe(ACTION_COSTS.unarmedAttack);
    expect(UNARMED_ATTACK.range).toBe('Melee');
    expect(UNARMED_ATTACK.autoHit).toBe(false);
  });
});
