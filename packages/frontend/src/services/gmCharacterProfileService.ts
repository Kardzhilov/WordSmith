import type { GetGmCharacterProfileResponse } from '@wordsmith/shared';
import { apiRequest } from './apiClient';

/** Loads a GM-managed character's combat profile, used to hydrate combat stats for the tracker. */
export async function fetchGmCharacterProfile(characterId: string): Promise<GetGmCharacterProfileResponse> {
  return apiRequest<GetGmCharacterProfileResponse>(`/gm/people/character-profile/${characterId}`);
}
