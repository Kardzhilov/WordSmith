import { describe, expect, it } from 'vitest';
import type { CombinedMonster } from '../../services/monsterService';
import { buildParticipantTemplate } from './encounterTemplates';
import type { EncounterCombatant } from './combatantModel';

const staticMonster = { name: 'Goblin', _rank: 'E', _sourceFile: 'goblin.json' } as CombinedMonster;
const customMonster = { name: 'Wisp', _rank: 'F', _sourceFile: 'wisp.json', _customMonsterId: 'cm-1' } as CombinedMonster;

describe('buildParticipantTemplate', () => {
  it('maps a character combatant to a partyCharacter template with team + partyId', () => {
    const combatant: EncounterCombatant = {
      id: 'c1', kind: 'character', team: 'team-a', name: 'Ari', characterId: 'char-1', partyId: 'party-1',
    };
    expect(buildParticipantTemplate(combatant)).toEqual({
      kind: 'partyCharacter',
      characterId: 'char-1',
      nameSnapshot: 'Ari',
      partyId: 'party-1',
      team: 'team-a',
    });
  });

  it('maps a static monster combatant to a staticMonster template', () => {
    const combatant: EncounterCombatant = {
      id: 'm1', kind: 'monster', team: 'enemies', name: 'Goblin', quantity: 3, monster: staticMonster,
    };
    expect(buildParticipantTemplate(combatant)).toEqual({
      kind: 'staticMonster',
      rank: 'E',
      name: 'Goblin',
      quantity: 3,
      sourceFile: 'goblin.json',
      team: 'enemies',
    });
  });

  it('maps a custom monster combatant to a customMonster template with snapshot', () => {
    const combatant: EncounterCombatant = {
      id: 'm2', kind: 'monster', team: 'enemies', name: 'Wisp', quantity: 1, monster: customMonster,
    };
    expect(buildParticipantTemplate(combatant)).toEqual({
      kind: 'customMonster',
      customMonsterId: 'cm-1',
      rank: 'F',
      name: 'Wisp',
      quantity: 1,
      snapshot: customMonster,
      team: 'enemies',
    });
  });
});
