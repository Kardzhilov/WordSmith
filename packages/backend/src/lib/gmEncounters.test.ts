import { describe, expect, it } from 'vitest';
import { DEFAULT_PLAYER_TEAM_ID, ENEMIES_TEAM_ID } from '@wordsmith/shared';
import { adaptStoredEncounter, groupCharactersByParty } from './gmEncounters.js';

const monsterTemplate = { kind: 'staticMonster', rank: 'Common', name: 'Slime', quantity: 2 } as const;

describe('adaptStoredEncounter', () => {
  it('adapts a legacy monster-only row into players + enemies teams with materialized members', () => {
    const members = new Map([
      ['party-1', [
        { characterId: 'char-1', name: 'Ari' },
        { characterId: 'char-2', name: 'Bo' },
      ]],
    ]);

    const result = adaptStoredEncounter(
      { partyId: 'party-1', teams: [], participantTemplates: [monsterTemplate] },
      members,
    );

    expect(result.teams).toEqual([
      { id: DEFAULT_PLAYER_TEAM_ID, label: 'Players' },
      { id: ENEMIES_TEAM_ID, label: 'Enemies', isHostileToAll: true },
    ]);
    expect(result.participantTemplates).toEqual([
      { ...monsterTemplate, team: ENEMIES_TEAM_ID },
      { kind: 'partyCharacter', characterId: 'char-1', nameSnapshot: 'Ari', partyId: 'party-1', team: DEFAULT_PLAYER_TEAM_ID },
      { kind: 'partyCharacter', characterId: 'char-2', nameSnapshot: 'Bo', partyId: 'party-1', team: DEFAULT_PLAYER_TEAM_ID },
    ]);
  });

  it('adapts a legacy row with no current members to enemies-only monster templates plus the player team', () => {
    const result = adaptStoredEncounter(
      { partyId: 'party-1', teams: [], participantTemplates: [monsterTemplate] },
      new Map(),
    );

    expect(result.teams.map((team) => team.id)).toEqual([DEFAULT_PLAYER_TEAM_ID, ENEMIES_TEAM_ID]);
    expect(result.participantTemplates).toEqual([{ ...monsterTemplate, team: ENEMIES_TEAM_ID }]);
  });

  it('passes a team-aware row through untouched', () => {
    const teams = [{ id: 'team-a', label: 'Team A' }, { id: ENEMIES_TEAM_ID, label: 'Enemies', isHostileToAll: true }];
    const templates = [
      { ...monsterTemplate, team: ENEMIES_TEAM_ID },
      { kind: 'partyCharacter', characterId: 'char-9', nameSnapshot: 'Cy', partyId: 'party-9', team: 'team-a' },
    ];

    const result = adaptStoredEncounter(
      { partyId: null, teams, participantTemplates: templates },
      new Map(),
    );

    expect(result.teams).toEqual(teams);
    expect(result.participantTemplates).toEqual(templates);
  });
});

describe('groupCharactersByParty', () => {
  it('groups and dedupes partyCharacter ids per party and ignores other kinds', () => {
    const grouped = groupCharactersByParty([
      monsterTemplate,
      { kind: 'partyCharacter', characterId: 'c1', nameSnapshot: 'A', partyId: 'p1', team: 'team-a' },
      { kind: 'partyCharacter', characterId: 'c1', nameSnapshot: 'A', partyId: 'p1', team: 'team-a' },
      { kind: 'partyCharacter', characterId: 'c2', nameSnapshot: 'B', partyId: 'p2', team: 'team-b' },
    ]);

    expect(grouped.get('p1')).toEqual(['c1']);
    expect(grouped.get('p2')).toEqual(['c2']);
    expect([...grouped.keys()]).toHaveLength(2);
  });
});
