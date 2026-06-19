import type {
  CreateGmEncounterRequest,
  GmEncounter,
  UpdateGmEncounterRequest,
} from '@wordsmith/shared';
import { apiRequest } from './apiClient';

const basePath = '/gm/encounters';
const itemPath = (encounterId: string): string => `${basePath}/${encounterId}`;

export const listGmEncounters = async (): Promise<GmEncounter[]> => (
  apiRequest<GmEncounter[]>(basePath)
);

export const getGmEncounter = async (encounterId: string): Promise<GmEncounter> => (
  apiRequest<GmEncounter>(itemPath(encounterId))
);

export const createGmEncounter = async (body: CreateGmEncounterRequest): Promise<GmEncounter> => (
  apiRequest<GmEncounter>(basePath, { method: 'POST', body })
);

export const updateGmEncounter = async (
  encounterId: string,
  body: UpdateGmEncounterRequest,
): Promise<GmEncounter> => (
  apiRequest<GmEncounter>(itemPath(encounterId), { method: 'PUT', body })
);

export const deleteGmEncounter = async (encounterId: string): Promise<void> => {
  await apiRequest(itemPath(encounterId), { method: 'DELETE' });
};
