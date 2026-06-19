import { beforeEach, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import type { GmCharacterProfile } from '@wordsmith/shared';
import { server } from '../../tests/setupTests.js';
import { API_BASE_URL, setAccessToken } from './apiClient';
import { loadSimulationInputsForCombatants } from './encounterSimulationInputService';
import type { CombinedMonster } from './monsterService';
import type { EncounterCombatant } from '../logic/encounterBuilder/combatantModel';

beforeEach(() => {
  setAccessToken('test-token');
});

const ariProfile: GmCharacterProfile = {
  id: 'char-1', name: 'Ari', species: 'Human', level: 3, currentHealth: 20, maxHealth: 24,
  currentStamina: 12, maxStamina: 18, defense: 6, regenerationRate: 1, speed: 30, words: [],
};

const goblin = {
  name: 'Goblin', _rank: 'E', _sourceFile: 'goblin.json',
} as CombinedMonster;

describe('loadSimulationInputsForCombatants', () => {
  it('builds team-tagged inputs from selected character + monster combatants', async () => {
    server.use(
      http.get(`*${API_BASE_URL}/gm/people/character-profile/char-1`, () => HttpResponse.json(ariProfile)),
    );

    const combatants: EncounterCombatant[] = [
      { id: 'c1', kind: 'character', team: 'team-a', name: 'Ari', characterId: 'char-1', partyId: 'p1' },
      { id: 'm1', kind: 'monster', team: 'enemies', name: 'Goblin', quantity: 2, monster: goblin },
    ];

    const result = await loadSimulationInputsForCombatants({ combatants });

    expect(result.partyProfiles).toEqual([{ profile: ariProfile, team: 'team-a' }]);
    expect(result.enemyRoster).toEqual([{ monster: goblin, quantity: 2, team: 'enemies' }]);
    expect(result.fallbackPartyMembers).toEqual([]);
  });

  it('falls back to linkedStats when the profile fetch fails', async () => {
    server.use(
      http.get(`*${API_BASE_URL}/gm/people/character-profile/char-2`, () => HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'x' } }, { status: 404 })),
    );
    const linkedStats = {
      version: '1.0', lastUpdated: '2026-06-18T12:00:00.000Z', characterId: 'char-2', characterName: 'Bo',
      species: 'Elf', level: 2, xp: 0,
      stats: { health: { current: 18, max: 22 }, stamina: { current: 12, max: 14 }, defence: 5, regen: 1, speed: 35 },
      words: [],
    };
    const combatants: EncounterCombatant[] = [
      { id: 'c2', kind: 'character', team: 'team-a', name: 'Bo', characterId: 'char-2', partyId: 'p1', linkedStats },
    ];

    const result = await loadSimulationInputsForCombatants({ combatants });

    expect(result.partyProfiles).toEqual([]);
    expect(result.fallbackPartyMembers).toEqual([
      { member: expect.objectContaining({ id: 'char-2', name: 'Bo', linkedStats }), team: 'team-a' },
    ]);
    expect(result.capabilityGaps.some((gap) => gap.code === 'missingFullCharacterProfile')).toBe(true);
  });
});
