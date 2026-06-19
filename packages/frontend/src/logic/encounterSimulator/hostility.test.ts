import { describe, expect, it } from 'vitest';
import { areHostile, countDistinctTeams } from './hostility';

describe('areHostile', () => {
  it('treats members of the same team as non-hostile', () => {
    expect(areHostile('players', 'players')).toBe(false);
  });

  it('treats members of different teams as hostile (free-for-all)', () => {
    expect(areHostile('players', 'enemies')).toBe(true);
    expect(areHostile('team-a', 'team-b')).toBe(true);
  });
});

describe('countDistinctTeams', () => {
  it('counts unique team ids', () => {
    expect(countDistinctTeams(['players', 'players', 'enemies'])).toBe(2);
  });

  it('returns 0 for an empty list and 1 for a single team', () => {
    expect(countDistinctTeams([])).toBe(0);
    expect(countDistinctTeams(['team-a', 'team-a'])).toBe(1);
  });
});
