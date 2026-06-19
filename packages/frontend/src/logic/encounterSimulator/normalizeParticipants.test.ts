import { describe, expect, it } from 'vitest';
import type { EncounterSimulationCapabilityGap, GmCharacterProfile } from '@wordsmith/shared';
import { normalizeParticipants } from './normalizeParticipants';
import type { EncounterSimulationInputs } from '../../services/encounterSimulationInputService';
import type { PartyMember } from '../../types/Party';
import type { CombinedMonster } from '../../services/monsterService';

const profile: GmCharacterProfile = {
  id: 'char-1',
  name: 'Ari',
  species: 'Human',
  level: 4,
  currentHealth: 25,
  maxHealth: 30,
  currentStamina: 16,
  maxStamina: 20,
  defense: 7,
  regenerationRate: 2,
  speed: 30,
  words: ['Spark', 'Guard'],
  specialCombatAbilities: [{ id: 'sca-1', name: 'Spark Jab', primaryCategory: 'damage', damageBase: '1d6', damageType: 'Fire', totalCost: 2 }],
};

const fallbackMember: PartyMember = {
  id: 'char-2',
  name: 'Bo',
  joinedAt: '2026-06-18T12:00:00.000Z',
  linkedStats: {
    version: '1.0',
    lastUpdated: '2026-06-18T12:00:00.000Z',
    characterId: 'char-2',
    characterName: 'Bo',
    species: 'Elf',
    level: 2,
    xp: 10,
    stats: {
      health: { current: 18, max: 22 },
      stamina: { current: 12, max: 14 },
      defence: 5,
      regen: 1,
      speed: 35,
    },
    words: ['Dash'],
  },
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
  immunities: ['Poison'],
  weaknesses: ['Holy'],
  resistances: ['Dark'],
  relations: [],
  size: 'Small',
  type: ['Humanoid'],
  rank: 'E',
  attitude: 'Hostile',
  _sourceFile: 'goblin.json',
  _rank: 'E',
};

const existingGap: EncounterSimulationCapabilityGap = {
  code: 'missingFullCharacterProfile',
  severity: 'warning',
  participantId: 'char-2',
  participantName: 'Bo',
  message: 'Could not load full character profile for Bo; simulator fidelity is reduced.',
};

describe('normalizeParticipants', () => {
  it('normalizes profiles, fallback linked stats, and monster roster into simulator participants', () => {
    const inputs: EncounterSimulationInputs = {
      partyProfiles: [{ profile, team: 'players' }],
      fallbackPartyMembers: [{ member: fallbackMember, team: 'players' }],
      enemyRoster: [{ monster: goblin, quantity: 2, team: 'enemies' }],
      capabilityGaps: [existingGap],
    };

    const result = normalizeParticipants(inputs);

    expect(result.participants.map((participant) => participant.name)).toEqual([
      'Ari',
      'Bo',
      'Goblin',
      'Goblin #2',
    ]);
    expect(result.participants[0]).toMatchObject({
      id: 'party-char-1',
      team: 'players',
      source: { kind: 'characterProfile', characterId: 'char-1' },
      maxHealth: 30,
      currentHealth: 25,
      maxStamina: 20,
      currentStamina: 16,
      defense: 7,
      speed: 30,
      level: 4,
    });
    expect(result.participants[0].actions).toContainEqual(expect.objectContaining({ kind: 'characterAbility', name: 'Spark Jab' }));
    expect(result.participants[1]).toMatchObject({
      id: 'party-char-2',
      team: 'players',
      source: { kind: 'linkedStatsFallback', characterId: 'char-2' },
      maxHealth: 22,
      currentHealth: 18,
      defense: 5,
    });
    expect(result.participants[2]).toMatchObject({
      id: 'enemy-goblin-1',
      team: 'enemies',
      source: { kind: 'monster', name: 'Goblin', rank: 'E' },
      immunities: ['Poison'],
      weaknesses: ['Holy'],
      resistances: ['Dark'],
    });
    expect(result.participants[2].actions).toContainEqual(expect.objectContaining({ kind: 'monsterAttack', name: 'Rusty Dagger' }));
    expect(result.capabilityGaps).toEqual(expect.arrayContaining([
      existingGap,
      expect.objectContaining({ code: 'linkedStatsFallbackUsed', participantId: 'char-2' }),
      expect.objectContaining({ code: 'unsupportedMonsterSpecialAbility', participantName: 'Goblin' }),
    ]));
  });

  it('assigns each participant the team id from its input entry', () => {
    const inputs: EncounterSimulationInputs = {
      partyProfiles: [{ profile, team: 'team-a' }],
      fallbackPartyMembers: [],
      enemyRoster: [{ monster: goblin, quantity: 1, team: 'team-b' }],
      capabilityGaps: [],
    };

    const result = normalizeParticipants(inputs);

    expect(result.participants.find((p) => p.name === 'Ari')?.team).toBe('team-a');
    expect(result.participants.find((p) => p.name === 'Goblin')?.team).toBe('team-b');
  });
});