import type {
  CreateSavedEncounterRequest,
  SavedEncounter,
  UpdateSavedEncounterRequest,
} from '@wordsmith/shared';
import { apiRequest } from './apiClient';

const savedEncounterPath = (partyId: string): string => `/parties/${partyId}/saved-encounters`;
const savedEncounterItemPath = (partyId: string, encounterId: string): string => (
  `${savedEncounterPath(partyId)}/${encounterId}`
);

export const listSavedEncounters = async (partyId: string): Promise<SavedEncounter[]> => (
  apiRequest<SavedEncounter[]>(savedEncounterPath(partyId))
);

export const createSavedEncounter = async (
  partyId: string,
  body: CreateSavedEncounterRequest,
): Promise<SavedEncounter> => (
  apiRequest<SavedEncounter>(savedEncounterPath(partyId), { method: 'POST', body })
);

export const updateSavedEncounter = async (
  partyId: string,
  encounterId: string,
  body: UpdateSavedEncounterRequest,
): Promise<SavedEncounter> => (
  apiRequest<SavedEncounter>(savedEncounterItemPath(partyId, encounterId), { method: 'PUT', body })
);

export const deleteSavedEncounter = async (partyId: string, encounterId: string): Promise<void> => {
  await apiRequest(savedEncounterItemPath(partyId, encounterId), { method: 'DELETE' });
};