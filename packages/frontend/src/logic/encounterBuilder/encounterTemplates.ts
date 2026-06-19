import type { EncounterParticipantTemplate } from '@wordsmith/shared';
import type { EncounterCombatant } from './combatantModel';

/** Maps a draft combatant to its persisted, team-tagged participant template (for `gmEncounterService`). */
export function buildParticipantTemplate(combatant: EncounterCombatant): EncounterParticipantTemplate {
  if (combatant.kind === 'character') {
    return {
      kind: 'partyCharacter',
      characterId: combatant.characterId,
      nameSnapshot: combatant.name,
      partyId: combatant.partyId,
      team: combatant.team,
    };
  }

  const { monster } = combatant;
  if ('_customMonsterId' in monster) {
    return {
      kind: 'customMonster',
      customMonsterId: monster._customMonsterId,
      rank: monster._rank,
      name: monster.name,
      quantity: combatant.quantity,
      snapshot: monster,
      team: combatant.team,
    };
  }
  return {
    kind: 'staticMonster',
    rank: monster._rank,
    name: monster.name,
    quantity: combatant.quantity,
    sourceFile: monster._sourceFile,
    team: combatant.team,
  };
}
