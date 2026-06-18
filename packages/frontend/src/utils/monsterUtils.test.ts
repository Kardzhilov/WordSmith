import { describe, it, expect } from 'vitest';
import {
  getRestIncrementByRank,
  incrementMonsterRest,
  resetMonsterRest,
  initializeMonsterRestValues,
} from './monsterUtils';

describe('getRestIncrementByRank', () => {
  it.each([
    ['F', 40],
    ['E', 35],
    ['D', 30],
    ['C', 20],
    ['B', 15],
    ['A', 10],
    ['S', 3],
    ['unknown', 25],
  ])('rank %s → %i', (rank, expected) => {
    expect(getRestIncrementByRank(rank)).toBe(expected);
  });

  it('is case-insensitive', () => {
    expect(getRestIncrementByRank('f')).toBe(40);
    expect(getRestIncrementByRank('s')).toBe(3);
  });
});

describe('initializeMonsterRestValues', () => {
  it('mirrors base into current', () => {
    expect(initializeMonsterRestValues(15)).toEqual({ baseRestCheck: 15, currentRestCheck: 15 });
  });
});

describe('incrementMonsterRest', () => {
  it('adds the rank-specific increment', () => {
    expect(incrementMonsterRest(0, 'E')).toBe(35);
    expect(incrementMonsterRest(10, 'A')).toBe(20);
  });
});

describe('resetMonsterRest', () => {
  it('returns the base unchanged', () => {
    expect(resetMonsterRest(50)).toBe(50);
  });
});
