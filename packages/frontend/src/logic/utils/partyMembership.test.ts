import { describe, it, expect } from 'vitest';
import {
  addPartyToCharacter,
  removePartyFromCharacter,
  syncMemberInParty,
} from './partyMembership';
import type { Character } from '../../types/Character';
import type { Party } from '../../types/Party';

const baseChar = (overrides: Partial<Character> = {}): Character => ({
  id: 'c1',
  name: 'Hero',
  species: 'Human',
  level: 1,
  xp: 0,
  growth: 0,
  growthGain: 0,
  age: 25,
  currentHealth: 10,
  maxHealth: 10,
  defense: 0,
  regenerationRate: 0,
  currentStamina: 10,
  maxStamina: 10,
  speed: 30,
  shield: false,
  words: ['', '', ''],
  wordsNum: 3,
  favAbility: false,
  interjections: 0,
  vitalityChecks: [],
  ...overrides,
});

const baseParty = (overrides: Partial<Party> = {}): Party => ({
  id: 'p1',
  name: 'Alpha',
  description: '',
  rank: 'F',
  credits: 0,
  createdBy: 'gm',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  members: [],
  quests: [],
  loot: [],
  notes: '',
  questsCompleted: 0,
  rankProgress: 0,
  ...overrides,
});

describe('addPartyToCharacter', () => {
  it('initialises parties on a character with none', () => {
    const out = addPartyToCharacter(baseChar({ parties: undefined }), { id: 'p1', name: 'Alpha' });
    expect(out.parties?.activePartyId).toBe('p1');
    expect(out.parties?.joinedParties).toEqual([
      expect.objectContaining({ id: 'p1', name: 'Alpha' }),
    ]);
  });
  it('switches activePartyId and appends a new joinedParties entry', () => {
    const c = baseChar({
      parties: {
        activePartyId: 'p0',
        joinedParties: [{ id: 'p0', name: 'Zero', joinedAt: '2024-01-01T00:00:00Z' }],
      },
    });
    const out = addPartyToCharacter(c, { id: 'p1', name: 'Alpha' });
    expect(out.parties?.activePartyId).toBe('p1');
    expect(out.parties?.joinedParties.map((p) => p.id)).toEqual(['p0', 'p1']);
  });
  it('does not duplicate when the party is already joined', () => {
    const c = baseChar({
      parties: {
        activePartyId: 'p0',
        joinedParties: [{ id: 'p1', name: 'Alpha', joinedAt: '2024-01-01T00:00:00Z' }],
      },
    });
    const out = addPartyToCharacter(c, { id: 'p1', name: 'Alpha' });
    expect(out.parties?.joinedParties.filter((p) => p.id === 'p1')).toHaveLength(1);
    expect(out.parties?.activePartyId).toBe('p1');
  });
  it('does not mutate the input character', () => {
    const c = baseChar({ parties: undefined });
    const snapshot = JSON.parse(JSON.stringify(c));
    addPartyToCharacter(c, { id: 'p1', name: 'Alpha' });
    expect(c).toEqual(snapshot);
  });
});

describe('removePartyFromCharacter', () => {
  it('clears activePartyId when removing the active party', () => {
    const c = baseChar({
      parties: {
        activePartyId: 'p1',
        joinedParties: [{ id: 'p1', name: 'Alpha', joinedAt: '2024-01-01T00:00:00Z' }],
      },
    });
    const out = removePartyFromCharacter(c, 'p1');
    expect(out.parties?.activePartyId).toBeUndefined();
    expect(out.parties?.joinedParties).toHaveLength(0);
  });
  it('keeps activePartyId when removing a non-active party', () => {
    const c = baseChar({
      parties: {
        activePartyId: 'p1',
        joinedParties: [
          { id: 'p1', name: 'Alpha', joinedAt: '2024-01-01T00:00:00Z' },
          { id: 'p2', name: 'Beta', joinedAt: '2024-01-02T00:00:00Z' },
        ],
      },
    });
    const out = removePartyFromCharacter(c, 'p2');
    expect(out.parties?.activePartyId).toBe('p1');
    expect(out.parties?.joinedParties.map((p) => p.id)).toEqual(['p1']);
  });
  it('is a no-op when the character has no parties', () => {
    const out = removePartyFromCharacter(baseChar({ parties: undefined }), 'whatever');
    expect(out.parties).toBeUndefined();
  });
});

describe('syncMemberInParty', () => {
  it('returns unchanged when the character is not a member', () => {
    const p = baseParty({ members: [] });
    const { party, changed } = syncMemberInParty(p, baseChar({ id: 'c1' }));
    expect(changed).toBe(false);
    expect(party).toBe(p);
  });
  it('returns unchanged when character has no id', () => {
    const { changed } = syncMemberInParty(baseParty(), baseChar({ id: undefined }));
    expect(changed).toBe(false);
  });
  it('returns unchanged when name/species/level all match', () => {
    const p = baseParty({
      members: [
        { id: 'c1', name: 'Hero', species: 'Human', level: 1, joinedAt: '2024-01-01T00:00:00Z' },
      ],
    });
    const { changed } = syncMemberInParty(
      p,
      baseChar({ id: 'c1', name: 'Hero', species: 'Human', level: 1 }),
    );
    expect(changed).toBe(false);
  });
  it('updates name/species/level and bumps updatedAt when any field differs', () => {
    const p = baseParty({
      members: [
        { id: 'c1', name: 'OldName', species: 'Human', level: 1, joinedAt: '2024-01-01T00:00:00Z' },
      ],
      updatedAt: '2024-01-01T00:00:00Z',
    });
    const { party, changed } = syncMemberInParty(
      p,
      baseChar({ id: 'c1', name: 'NewName', species: 'Elf', level: 3 }),
    );
    expect(changed).toBe(true);
    expect(party.members[0]).toMatchObject({ name: 'NewName', species: 'Elf', level: 3 });
    expect(party.updatedAt).not.toBe('2024-01-01T00:00:00Z');
  });
});
