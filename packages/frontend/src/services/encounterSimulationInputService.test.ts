import { beforeEach, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import type { GmCharacterProfile } from '@wordsmith/shared';
import { server } from '../../tests/setupTests.js';
import { API_BASE_URL, setAccessToken } from './apiClient';
import { loadEncounterSimulationInputs } from './encounterSimulationInputService';
import type { CombinedMonster } from './monsterService';
import type { Party } from '../types/Party';

beforeEach(() => {
  setAccessToken('test-token');
});

const party: Party = {
  id: 'party-1',
  name: 'Lantern Company',
  description: '',
  rank: 'F',
  credits: 0,
  createdBy: 'gm-1',
  createdAt: '2026-06-18T12:00:00.000Z',
  updatedAt: '2026-06-18T12:00:00.000Z',
  members: [
    {
      id: 'char-1',
      name: 'Ari',
      level: 3,
      joinedAt: '2026-06-18T12:00:00.000Z',
      linkedStats: {
        version: '1.0',
        lastUpdated: '2026-06-18T12:00:00.000Z',
        characterId: 'char-1',
        characterName: 'Ari',
        species: 'Human',
        level: 3,
        xp: 42,
        stats: {
          health: { current: 20, max: 24 },
          stamina: { current: 12, max: 18 },
          defence: 6,
          regen: 1,
          speed: 30,
        },
        words: ['Spark', 'Guard'],
      },
    },
    {
      id: 'char-2',
      name: 'Bo',
      level: 1,
      joinedAt: '2026-06-18T12:00:00.000Z',
      linkedStats: null,
    },
  ],
  quests: [],
  loot: [],
  notes: '',
  questsCompleted: 0,
  rankProgress: 0,
};

const ariProfile: GmCharacterProfile = {
  id: 'char-1',
  name: 'Ari',
  species: 'Human',
  level: 3,
  xp: 42,
  growth: 2,
  age: 27,
  currentHealth: 20,
  maxHealth: 24,
  currentStamina: 12,
  maxStamina: 18,
  defense: 6,
  regenerationRate: 1,
  speed: 30,
  shield: false,
  words: ['Spark', 'Guard'],
  wordsNum: 2,
  favAbility: true,
  credits: 5,
  learnedSkills: [{ id: 'skill-1', name: 'Brace', description: 'Hold the line.' }],
  inventory: [{ id: 'wand-1', name: 'Practice Wand', quantity: 1 }],
  specialCombatAbilities: [{ id: 'sca-1', name: 'Spark Jab', primaryCategory: 'damage', damageBase: '1d6', totalCost: 2 }],
  notes: { other: 'Profile fetched for simulation.' },
  wordPresets: [{ id: 'preset-1', name: 'Spark Guard', selectedWordIndices: [0, 1] }],
  modifiers: { maxStamina: 2 },
  channelingStone: 'Amber',
};

const goblin: CombinedMonster = {
  name: 'Goblin',
  description: 'A small hostile creature.',
  health: 15,
  defense: 4,
  actions: 3,
  speed: 6,
  movement_types: ['Land'],
  attacks: [{ name: 'Rusty Dagger', toHit: '+3', damage: '1d4+2', damageType: 'Normal', range: 'Melee', target: 'Single', exertion: 1 }],
  specialAbilities: ['Pack Tactics: advantage near allies'],
  restCheck: 10,
  immunities: [],
  weaknesses: [],
  resistances: [],
  relations: [],
  size: 'Small',
  type: ['Humanoid'],
  rank: 'E',
  attitude: 'Hostile',
  _sourceFile: 'goblin.json',
  _rank: 'E',
};

describe('loadEncounterSimulationInputs', () => {
  it('fetches full GM character profiles and preserves encounter roster monsters', async () => {
    const requestedProfiles: string[] = [];
    server.use(
      http.get(`*${API_BASE_URL}/gm/people/character-profile/:characterId`, ({ params }) => {
        requestedProfiles.push(String(params.characterId));
        if (params.characterId === 'char-1') return HttpResponse.json(ariProfile);
        return HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'Character not found' } }, { status: 404 });
      }),
    );

    const result = await loadEncounterSimulationInputs({
      party,
      roster: [{ monster: goblin, quantity: 2 }],
    });

    expect(requestedProfiles).toEqual(['char-1', 'char-2']);
    expect(result.partyProfiles).toEqual([{ profile: ariProfile, team: 'players' }]);
    expect(result.enemyRoster).toEqual([{ monster: goblin, quantity: 2, team: 'enemies' }]);
    expect(result.capabilityGaps).toEqual([
      expect.objectContaining({ code: 'missingFullCharacterProfile', participantId: 'char-2' }),
      expect.objectContaining({ code: 'missingLinkedStatsFallback', participantId: 'char-2' }),
    ]);
  });
});