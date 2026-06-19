import { describe, expect, it } from 'vitest';
import { ENEMIES_TEAM_ID } from '@wordsmith/shared';
import type { CombinedMonster } from '../../services/monsterService';
import {
  addTeam,
  createEncounterDraft,
  nextTeamId,
  removeCombatant,
  removeTeam,
  renameTeam,
  setCombatantTeam,
  upsertCombatant,
  type EncounterCombatant,
} from './combatantModel';

const monster = (id: string, team: string, quantity = 1): EncounterCombatant => ({
  id,
  kind: 'monster',
  team,
  name: id,
  quantity,
  monster: { name: id, _rank: 'F', _sourceFile: `${id}.json` } as CombinedMonster,
});

const character = (id: string, team: string, partyId = 'p1'): EncounterCombatant => ({
  id,
  kind: 'character',
  team,
  name: id,
  characterId: id,
  partyId,
});

describe('createEncounterDraft', () => {
  it('seeds the default players + enemies teams and an empty combatant list', () => {
    const draft = createEncounterDraft();
    expect(draft.teams.map((t) => t.id)).toEqual(['players', 'enemies']);
    expect(draft.combatants).toEqual([]);
  });
});

describe('nextTeamId', () => {
  it('returns the first unused team-x slug', () => {
    expect(nextTeamId([{ id: 'players' }])).toBe('team-a');
    expect(nextTeamId([{ id: 'team-a' }, { id: 'team-b' }])).toBe('team-c');
  });
});

describe('team management', () => {
  it('adds a team with a generated id', () => {
    const draft = addTeam(createEncounterDraft(), 'Bandits');
    expect(draft.teams[draft.teams.length - 1]).toEqual({ id: 'team-a', label: 'Bandits' });
  });

  it('renames a team', () => {
    const draft = renameTeam(createEncounterDraft(), 'players', 'Heroes');
    expect(draft.teams.find((t) => t.id === 'players')?.label).toBe('Heroes');
  });

  it('removes an unused, non-reserved team', () => {
    const draft = addTeam(createEncounterDraft(), 'Bandits');
    const after = removeTeam(draft, 'team-a');
    expect(after.teams.map((t) => t.id)).toEqual(['players', 'enemies']);
  });

  it('refuses to remove the reserved enemies team', () => {
    expect(() => removeTeam(createEncounterDraft(), ENEMIES_TEAM_ID)).toThrow(/reserved/i);
  });

  it('refuses to remove a team that still has combatants', () => {
    let draft = createEncounterDraft();
    draft = addTeam(draft, 'Bandits'); // team-a
    draft = upsertCombatant(draft, monster('slime', 'team-a'));
    expect(() => removeTeam(draft, 'team-a')).toThrow(/in use/i);
  });
});

describe('combatant management', () => {
  it('adds and removes combatants', () => {
    let draft = createEncounterDraft();
    draft = upsertCombatant(draft, character('ari', 'players'));
    draft = upsertCombatant(draft, monster('slime', 'enemies'));
    expect(draft.combatants).toHaveLength(2);
    draft = removeCombatant(draft, 'ari');
    expect(draft.combatants.map((c) => c.id)).toEqual(['slime']);
  });

  it('replaces a combatant with the same id (upsert)', () => {
    let draft = createEncounterDraft();
    draft = upsertCombatant(draft, monster('slime', 'enemies'));
    draft = upsertCombatant(draft, monster('slime', 'enemies', 3));
    expect(draft.combatants).toHaveLength(1);
    expect(draft.combatants[0]).toMatchObject({ id: 'slime', quantity: 3 });
  });

  it('moves a combatant to another declared team', () => {
    let draft = createEncounterDraft();
    draft = addTeam(draft, 'Bandits'); // team-a
    draft = upsertCombatant(draft, monster('slime', 'enemies'));
    draft = setCombatantTeam(draft, 'slime', 'team-a');
    expect(draft.combatants[0].team).toBe('team-a');
  });

  it('refuses to move a combatant to an undeclared team', () => {
    let draft = createEncounterDraft();
    draft = upsertCombatant(draft, monster('slime', 'enemies'));
    expect(() => setCombatantTeam(draft, 'slime', 'ghosts')).toThrow(/not declared/i);
  });
});
