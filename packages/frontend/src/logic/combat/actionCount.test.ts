import { describe, it, expect } from 'vitest';
import { actionsForStamina } from './actionCount';

describe('logic/combat/actionCount.actionsForStamina', () => {
  it('returns 0 actions for 0 stamina', () => {
    expect(actionsForStamina(0)).toBe(0);
  });

  it.each([
    [1, 1], [5, 1], [10, 1],
    [11, 2], [20, 2],
    [21, 3], [30, 3],
    [31, 4], [40, 4],
    [41, 5], [50, 5],
  ])('stamina %i → %i actions', (stamina, expected) => {
    expect(actionsForStamina(stamina)).toBe(expected);
  });

  it('returns 6 actions at or above the 51+ threshold', () => {
    expect(actionsForStamina(51)).toBe(6);
    expect(actionsForStamina(1000)).toBe(6);
  });

  it('returns 0 actions for negative stamina (no matching range)', () => {
    expect(actionsForStamina(-1)).toBe(0);
  });
});
