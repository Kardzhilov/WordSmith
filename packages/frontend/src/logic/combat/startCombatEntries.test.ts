import { describe, it, expect, vi } from 'vitest';
import type { GmCharacterProfile } from '@wordsmith/shared';
import { buildStartCombatEntries } from './startCombatEntries';
import type { StartCombatParticipant } from '../../types/Combat';
import type { CombinedMonster } from '../../services/monsterService';
import type { SharedStats } from '../../types/SharedStats';

const slime = {
  name: 'Training Slime',
  health: 10,
  defense: 2,
  _rank: 'F',
  restCheck: 5,
} as unknown as CombinedMonster;

describe('buildStartCombatEntries', () => {
  it('expands monster quantity into team-tagged entries', async () => {
    const participants: StartCombatParticipant[] = [
      { kind: 'monster', team: 'enemies', teamLabel: 'Enemies', monster: slime, quantity: 2 },
    ];

    const entries = await buildStartCombatEntries(participants, { fetchProfile: vi.fn() });

    expect(entries).toHaveLength(2);
    expect(entries.every((e) => e.type === 'monster' && e.team === 'enemies' && e.teamLabel === 'Enemies')).toBe(true);
    expect(entries[0].monsterData?.health).toBe(10);
    expect(entries[0].monsterData?.maxHealth).toBe(10);
    expect(entries[0].id).not.toBe(entries[1].id);
  });

  it('reuses linkedStats for a character without fetching a profile', async () => {
    const fetchProfile = vi.fn();
    const linkedStats = { characterId: 'c1', characterName: 'Ari' } as unknown as SharedStats;

    const entries = await buildStartCombatEntries([
      { kind: 'character', team: 'players', teamLabel: 'Players', characterId: 'c1', name: 'Ari', linkedStats },
    ], { fetchProfile });

    expect(fetchProfile).not.toHaveBeenCalled();
    expect(entries[0]).toMatchObject({ type: 'character', team: 'players', teamLabel: 'Players', characterId: 'c1', name: 'Ari' });
    expect(entries[0].linkedStats).toBe(linkedStats);
  });

  it('fetches and maps a profile when a character has no linkedStats', async () => {
    const profile: GmCharacterProfile = {
      id: 'c2',
      name: 'Bo',
      species: 'Human',
      level: 4,
      maxHealth: 20,
      currentHealth: 18,
      defense: 3,
      speed: 30,
    } as GmCharacterProfile;
    const fetchProfile = vi.fn<(id: string) => Promise<GmCharacterProfile>>().mockResolvedValue(profile);

    const entries = await buildStartCombatEntries([
      { kind: 'character', team: 'players', teamLabel: 'Players', characterId: 'c2', name: 'Bo' },
    ], { fetchProfile });

    expect(fetchProfile).toHaveBeenCalledWith('c2');
    expect(entries[0].linkedStats?.characterName).toBe('Bo');
    expect(entries[0].linkedStats?.stats.health.max).toBe(20);
  });

  it('leaves linkedStats null when the profile fetch fails', async () => {
    const fetchProfile = vi.fn<(id: string) => Promise<GmCharacterProfile>>().mockRejectedValue(new Error('boom'));

    const entries = await buildStartCombatEntries([
      { kind: 'character', team: 'players', teamLabel: 'Players', characterId: 'c3', name: 'Cy' },
    ], { fetchProfile });

    expect(entries[0].linkedStats).toBeNull();
  });
});
