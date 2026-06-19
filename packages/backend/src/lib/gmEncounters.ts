import {
  DEFAULT_PLAYER_TEAM_ID,
  ENEMIES_TEAM_ID,
  defaultEncounterTeams,
} from '@wordsmith/shared';
import type { EncounterParticipantTemplate, EncounterTeam } from '@wordsmith/shared';

/** Minimal stored shape the adapter needs (JSON columns are typed as unknown). */
export interface StoredEncounterShape {
  partyId: string | null;
  teams: unknown;
  participantTemplates: unknown;
}

export interface PartyMemberLite {
  characterId: string;
  name: string;
}

export interface AdaptedEncounter {
  teams: EncounterTeam[];
  participantTemplates: EncounterParticipantTemplate[];
}

const asTeams = (value: unknown): EncounterTeam[] => (Array.isArray(value) ? (value as EncounterTeam[]) : []);
const asTemplates = (value: unknown): EncounterParticipantTemplate[] => (
  Array.isArray(value) ? (value as EncounterParticipantTemplate[]) : []
);

/**
 * Read-time adapter. A legacy row (no `teams`, a non-null `partyId`) is synthesized into the
 * default players + enemies teams: stored monster templates join the enemies team and the
 * party's current members are materialized as player-team `partyCharacter` templates.
 * Team-aware rows are returned unchanged.
 */
export function adaptStoredEncounter(
  row: StoredEncounterShape,
  membersByPartyId: Map<string, PartyMemberLite[]>,
): AdaptedEncounter {
  const teams = asTeams(row.teams);
  const templates = asTemplates(row.participantTemplates);

  const isLegacy = teams.length === 0 && row.partyId !== null;
  if (!isLegacy) {
    return { teams, participantTemplates: templates };
  }

  const monsterTemplates: EncounterParticipantTemplate[] = templates
    .filter((template) => template.kind !== 'partyCharacter')
    .map((template) => ({ ...template, team: ENEMIES_TEAM_ID }));

  const members = membersByPartyId.get(row.partyId as string) ?? [];
  const memberTemplates: EncounterParticipantTemplate[] = members.map((member) => ({
    kind: 'partyCharacter',
    characterId: member.characterId,
    nameSnapshot: member.name,
    partyId: row.partyId as string,
    team: DEFAULT_PLAYER_TEAM_ID,
  }));

  return {
    teams: defaultEncounterTeams(),
    participantTemplates: [...monsterTemplates, ...memberTemplates],
  };
}

/**
 * Groups `partyCharacter` templates by their `partyId`, deduping character ids per party.
 * Shared by the route's authorization loop and membership validation so they cannot diverge.
 */
export function groupCharactersByParty(templates: EncounterParticipantTemplate[]): Map<string, string[]> {
  const grouped = new Map<string, string[]>();
  for (const template of templates) {
    if (template.kind !== 'partyCharacter' || !template.partyId) continue;
    const existing = grouped.get(template.partyId) ?? [];
    if (!existing.includes(template.characterId)) existing.push(template.characterId);
    grouped.set(template.partyId, existing);
  }
  return grouped;
}
