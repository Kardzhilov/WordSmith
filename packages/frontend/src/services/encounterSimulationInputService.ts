import type {
  EncounterSimulationCapabilityGap,
  GetGmCharacterProfileResponse,
  GmCharacterProfile,
} from '@wordsmith/shared';
import { DEFAULT_PLAYER_TEAM_ID, ENEMIES_TEAM_ID } from '@wordsmith/shared';
import type { Party } from '../types/Party';
import type { EncounterCombatant } from '../logic/encounterBuilder/combatantModel';
import type { CombinedMonster } from './monsterService';
import { apiRequest } from './apiClient';

export interface EncounterSimulationRosterItem {
  monster: CombinedMonster;
  quantity: number;
}

export interface LoadEncounterSimulationInputsRequest {
  party: Party;
  roster: EncounterSimulationRosterItem[];
}

/** Team-tagged simulator input entries. Team ids flow from these into `normalizeParticipants`. */
export interface SimProfileEntry {
  profile: GmCharacterProfile;
  team: string;
}

export interface SimFallbackEntry {
  member: Party['members'][number];
  team: string;
}

export interface SimMonsterEntry {
  monster: CombinedMonster;
  quantity: number;
  team: string;
}

export interface EncounterSimulationInputs {
  partyProfiles: SimProfileEntry[];
  fallbackPartyMembers: SimFallbackEntry[];
  enemyRoster: SimMonsterEntry[];
  capabilityGaps: EncounterSimulationCapabilityGap[];
}

export async function loadEncounterSimulationInputs({
  party,
  roster,
}: LoadEncounterSimulationInputsRequest): Promise<EncounterSimulationInputs> {
  const partyProfiles: SimProfileEntry[] = [];
  const fallbackPartyMembers: SimFallbackEntry[] = [];
  const capabilityGaps: EncounterSimulationCapabilityGap[] = [];

  for (const member of party.members) {
    try {
      const profile = await apiRequest<GetGmCharacterProfileResponse>(`/gm/people/character-profile/${member.id}`);
      partyProfiles.push({ profile, team: DEFAULT_PLAYER_TEAM_ID });
    } catch {
      capabilityGaps.push({
        code: 'missingFullCharacterProfile',
        severity: 'warning',
        participantId: member.id,
        participantName: member.name,
        message: `Could not load full character profile for ${member.name}; simulator fidelity is reduced.`,
      });

      if (member.linkedStats) {
        fallbackPartyMembers.push({ member, team: DEFAULT_PLAYER_TEAM_ID });
      } else {
        capabilityGaps.push({
          code: 'missingLinkedStatsFallback',
          severity: 'error',
          participantId: member.id,
          participantName: member.name,
          message: `${member.name} has no linked stats fallback and cannot be simulated yet.`,
        });
      }
    }
  }

  return {
    partyProfiles,
    fallbackPartyMembers,
    enemyRoster: roster.map(({ monster, quantity }) => ({ monster, quantity, team: ENEMIES_TEAM_ID })),
    capabilityGaps,
  };
}

export interface LoadSimInputsForCombatantsRequest {
  combatants: EncounterCombatant[];
}

/** Builds team-tagged simulator inputs from the builder's selected combatants (true N-team). */
export async function loadSimulationInputsForCombatants({
  combatants,
}: LoadSimInputsForCombatantsRequest): Promise<EncounterSimulationInputs> {
  const partyProfiles: SimProfileEntry[] = [];
  const fallbackPartyMembers: SimFallbackEntry[] = [];
  const enemyRoster: SimMonsterEntry[] = [];
  const capabilityGaps: EncounterSimulationCapabilityGap[] = [];

  for (const combatant of combatants) {
    if (combatant.kind === 'monster') {
      enemyRoster.push({ monster: combatant.monster, quantity: combatant.quantity, team: combatant.team });
      continue;
    }

    try {
      const profile = await apiRequest<GetGmCharacterProfileResponse>(`/gm/people/character-profile/${combatant.characterId}`);
      partyProfiles.push({ profile, team: combatant.team });
    } catch {
      capabilityGaps.push({
        code: 'missingFullCharacterProfile',
        severity: 'warning',
        participantId: combatant.characterId,
        participantName: combatant.name,
        message: `Could not load full character profile for ${combatant.name}; simulator fidelity is reduced.`,
      });

      if (combatant.linkedStats) {
        const member: Party['members'][number] = {
          id: combatant.characterId,
          name: combatant.name,
          joinedAt: '',
          linkedStats: combatant.linkedStats,
        };
        fallbackPartyMembers.push({ member, team: combatant.team });
      } else {
        capabilityGaps.push({
          code: 'missingLinkedStatsFallback',
          severity: 'error',
          participantId: combatant.characterId,
          participantName: combatant.name,
          message: `${combatant.name} has no linked stats fallback and cannot be simulated yet.`,
        });
      }
    }
  }

  return { partyProfiles, fallbackPartyMembers, enemyRoster, capabilityGaps };
}