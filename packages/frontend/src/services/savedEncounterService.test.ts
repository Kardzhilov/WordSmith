import { beforeEach, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import type { CreateSavedEncounterRequest, SavedEncounter, UpdateSavedEncounterRequest } from '@wordsmith/shared';
import { server } from '../../tests/setupTests.js';
import { API_BASE_URL, setAccessToken } from './apiClient';
import {
  createSavedEncounter,
  deleteSavedEncounter,
  listSavedEncounters,
  updateSavedEncounter,
} from './savedEncounterService';

beforeEach(() => {
  setAccessToken('test-token');
});

const partyId = 'party-1';
const encounter: SavedEncounter = {
  id: 'encounter-1',
  gmUserId: 'gm-1',
  partyId,
  name: 'Cave Ambush',
  description: 'Two slimes block the tunnel.',
  participantTemplates: [
    { kind: 'staticMonster', rank: 'Common', name: 'Training Slime', quantity: 2 },
  ],
  difficultySnapshot: {
    version: 1,
    label: 'Moderate',
    totalThreat: 24,
    partySize: 3,
  },
  createdAt: '2026-06-18T12:00:00.000Z',
  updatedAt: '2026-06-18T12:00:00.000Z',
};

describe('savedEncounterService', () => {
  it('lists saved encounters for a party', async () => {
    server.use(
      http.get(`*${API_BASE_URL}/parties/${partyId}/saved-encounters`, () => HttpResponse.json([encounter])),
    );

    await expect(listSavedEncounters(partyId)).resolves.toEqual([encounter]);
  });

  it('creates a saved encounter with the shared request body', async () => {
    const body: CreateSavedEncounterRequest = {
      name: encounter.name,
      description: encounter.description,
      participantTemplates: encounter.participantTemplates,
      difficultySnapshot: encounter.difficultySnapshot,
    };
    let captured: CreateSavedEncounterRequest | null = null;
    server.use(
      http.post(`*${API_BASE_URL}/parties/${partyId}/saved-encounters`, async ({ request }) => {
        captured = (await request.json()) as CreateSavedEncounterRequest;
        return HttpResponse.json(encounter, { status: 201 });
      }),
    );

    await expect(createSavedEncounter(partyId, body)).resolves.toEqual(encounter);
    expect(captured).toEqual(body);
  });

  it('updates a saved encounter', async () => {
    const body: UpdateSavedEncounterRequest = { name: 'After', participantTemplates: encounter.participantTemplates };
    let captured: UpdateSavedEncounterRequest | null = null;
    server.use(
      http.put(`*${API_BASE_URL}/parties/${partyId}/saved-encounters/${encounter.id}`, async ({ request }) => {
        captured = (await request.json()) as UpdateSavedEncounterRequest;
        return HttpResponse.json({ ...encounter, name: body.name });
      }),
    );

    const updated = await updateSavedEncounter(partyId, encounter.id, body);

    expect(updated.name).toBe('After');
    expect(captured).toEqual(body);
  });

  it('deletes a saved encounter', async () => {
    let called = false;
    server.use(
      http.delete(`*${API_BASE_URL}/parties/${partyId}/saved-encounters/${encounter.id}`, () => {
        called = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await deleteSavedEncounter(partyId, encounter.id);

    expect(called).toBe(true);
  });
});