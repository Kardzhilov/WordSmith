import { describe, expect, it, vi } from 'vitest';
import type { GmCharacterProfile } from '@wordsmith/shared';
import type { SharedStats } from '../../types/SharedStats';
import { gmProfileToSharedStats, resolveCharacterCombatantStats } from './characterStats';

const profile: GmCharacterProfile = {
  id: 'char-1',
  name: 'Ari',
  species: 'Human',
  level: 4,
  xp: 120,
  currentHealth: 25,
  maxHealth: 30,
  currentStamina: 16,
  maxStamina: 20,
  defense: 7,
  regenerationRate: 2,
  speed: 30,
  words: ['Fire', 'Ice'],
};

describe('gmProfileToSharedStats', () => {
  it('maps a GM character profile onto the SharedStats shape', () => {
    const stats = gmProfileToSharedStats(profile, '2026-06-19T00:00:00.000Z');
    expect(stats).toEqual<SharedStats>({
      version: '1.0',
      lastUpdated: '2026-06-19T00:00:00.000Z',
      characterId: 'char-1',
      characterName: 'Ari',
      species: 'Human',
      level: 4,
      xp: 120,
      stats: {
        health: { current: 25, max: 30 },
        stamina: { current: 16, max: 20 },
        defence: 7,
        regen: 2,
        speed: 30,
      },
      words: ['Fire', 'Ice'],
    });
  });

  it('applies safe fallbacks for missing fields', () => {
    const stats = gmProfileToSharedStats({ id: 'c2', name: 'Bo' }, '2026-06-19T00:00:00.000Z');
    expect(stats.species).toBe('???');
    expect(stats.stats.health).toEqual({ current: 0, max: 0 });
    expect(stats.words).toEqual([]);
  });
});

describe('resolveCharacterCombatantStats', () => {
  it('uses provided linkedStats without fetching a profile', async () => {
    const linkedStats = { characterId: 'char-1' } as SharedStats;
    const fetchProfile = vi.fn();
    const result = await resolveCharacterCombatantStats({ characterId: 'char-1', linkedStats, fetchProfile });
    expect(result).toBe(linkedStats);
    expect(fetchProfile).not.toHaveBeenCalled();
  });

  it('fetches and maps a profile when no linkedStats are available', async () => {
    const fetchProfile = vi.fn().mockResolvedValue(profile);
    const result = await resolveCharacterCombatantStats({ characterId: 'char-1', fetchProfile });
    expect(fetchProfile).toHaveBeenCalledWith('char-1');
    expect(result?.characterName).toBe('Ari');
    expect(result?.stats.defence).toBe(7);
  });

  it('returns null when the profile cannot be loaded', async () => {
    const fetchProfile = vi.fn().mockRejectedValue(new Error('boom'));
    const result = await resolveCharacterCombatantStats({ characterId: 'char-1', fetchProfile });
    expect(result).toBeNull();
  });
});
