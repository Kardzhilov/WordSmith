import type {
  EncounterSimulationCapabilityGap,
  GetGmCharacterProfileResponse,
  GmCharacterProfile,
} from '@wordsmith/shared';
import type { Party } from '../types/Party';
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

export interface EncounterSimulationInputs {
  partyProfiles: GmCharacterProfile[];
  fallbackPartyMembers: Party['members'];
  enemyRoster: EncounterSimulationRosterItem[];
  capabilityGaps: EncounterSimulationCapabilityGap[];
}

export async function loadEncounterSimulationInputs({
  party,
  roster,
}: LoadEncounterSimulationInputsRequest): Promise<EncounterSimulationInputs> {
  const partyProfiles: GmCharacterProfile[] = [];
  const fallbackPartyMembers: Party['members'] = [];
  const capabilityGaps: EncounterSimulationCapabilityGap[] = [];

  for (const member of party.members) {
    try {
      const profile = await apiRequest<GetGmCharacterProfileResponse>(`/gm/people/character-profile/${member.id}`);
      partyProfiles.push(profile);
    } catch {
      capabilityGaps.push({
        code: 'missingFullCharacterProfile',
        severity: 'warning',
        participantId: member.id,
        participantName: member.name,
        message: `Could not load full character profile for ${member.name}; simulator fidelity is reduced.`,
      });

      if (member.linkedStats) {
        fallbackPartyMembers.push(member);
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
    enemyRoster: roster,
    capabilityGaps,
  };
}