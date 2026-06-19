import type { EncounterTeam } from '@wordsmith/shared';
import { ENEMIES_TEAM_ID, defaultEncounterTeams } from '@wordsmith/shared';
import type { CombinedMonster } from '../../services/monsterService';
import type { SharedStats } from '../../types/SharedStats';

/** A combatant selected into an encounter draft, assigned to a team. */
export type EncounterCombatant =
  | {
      id: string;
      kind: 'character';
      team: string;
      name: string;
      characterId: string;
      partyId: string;
      /** Cached stats from the active party / people-data, when available (for Start Combat + sim). */
      linkedStats?: SharedStats | null;
    }
  | {
      id: string;
      kind: 'monster';
      team: string;
      name: string;
      quantity: number;
      /** Full resolved monster — source of rank/sourceFile/customMonsterId/threat and sim stats. */
      monster: CombinedMonster;
    };

export interface EncounterDraft {
  teams: EncounterTeam[];
  combatants: EncounterCombatant[];
}

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';

/** First `team-x` slug not already used by the given teams. */
export function nextTeamId(teams: Array<{ id: string }>): string {
  const used = new Set(teams.map((team) => team.id));
  for (const letter of ALPHABET) {
    const candidate = `team-${letter}`;
    if (!used.has(candidate)) return candidate;
  }
  // Fallback for the (practically impossible) >26 teams case.
  return `team-${teams.length + 1}`;
}

export function createEncounterDraft(): EncounterDraft {
  return { teams: defaultEncounterTeams(), combatants: [] };
}

export function addTeam(draft: EncounterDraft, label: string): EncounterDraft {
  const id = nextTeamId(draft.teams);
  return { ...draft, teams: [...draft.teams, { id, label }] };
}

export function renameTeam(draft: EncounterDraft, teamId: string, label: string): EncounterDraft {
  return {
    ...draft,
    teams: draft.teams.map((team) => (team.id === teamId ? { ...team, label } : team)),
  };
}

export function removeTeam(draft: EncounterDraft, teamId: string): EncounterDraft {
  if (teamId === ENEMIES_TEAM_ID) {
    throw new Error('The Enemies team is reserved and cannot be removed.');
  }
  if (draft.combatants.some((combatant) => combatant.team === teamId)) {
    throw new Error('Cannot remove a team that is still in use by a combatant.');
  }
  return { ...draft, teams: draft.teams.filter((team) => team.id !== teamId) };
}

export function upsertCombatant(draft: EncounterDraft, combatant: EncounterCombatant): EncounterDraft {
  const exists = draft.combatants.some((existing) => existing.id === combatant.id);
  const combatants = exists
    ? draft.combatants.map((existing) => (existing.id === combatant.id ? combatant : existing))
    : [...draft.combatants, combatant];
  return { ...draft, combatants };
}

export function removeCombatant(draft: EncounterDraft, combatantId: string): EncounterDraft {
  return { ...draft, combatants: draft.combatants.filter((combatant) => combatant.id !== combatantId) };
}

export function setCombatantTeam(draft: EncounterDraft, combatantId: string, teamId: string): EncounterDraft {
  if (!draft.teams.some((team) => team.id === teamId)) {
    throw new Error(`Team "${teamId}" is not declared in this encounter.`);
  }
  return {
    ...draft,
    combatants: draft.combatants.map((combatant) => (
      combatant.id === combatantId ? { ...combatant, team: teamId } : combatant
    )),
  };
}
