import { beforeEach, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import type { CreateGmEncounterRequest, GmEncounter } from '@wordsmith/shared';
import { server } from '../../tests/setupTests.js';
import { API_BASE_URL, setAccessToken } from './apiClient';
import {
  createGmEncounter,
  deleteGmEncounter,
  getGmEncounter,
  listGmEncounters,
  updateGmEncounter,
} from './gmEncounterService';

beforeEach(() => {
  setAccessToken('test-token');
});

const encounter: GmEncounter = {
  id: 'encounter-1',
  gmUserId: 'gm-1',
  partyId: null,
  name: 'Crossroads',
  description: null,
  teams: [
    { id: 'players', label: 'Players' },
    { id: 'enemies', label: 'Enemies', isHostileToAll: true },
  ],
  participantTemplates: [
    { kind: 'staticMonster', rank: 'Common', name: 'Slime', quantity: 1, team: 'enemies' },
  ],
  difficultySnapshot: null,
  createdAt: '2026-06-19T00:00:00.000Z',
  updatedAt: '2026-06-19T00:00:00.000Z',
};

describe('gmEncounterService', () => {
  it('lists GM encounters', async () => {
    server.use(http.get(`*${API_BASE_URL}/gm/encounters`, () => HttpResponse.json([encounter])));
    await expect(listGmEncounters()).resolves.toEqual([encounter]);
  });

  it('gets a single GM encounter', async () => {
    server.use(http.get(`*${API_BASE_URL}/gm/encounters/${encounter.id}`, () => HttpResponse.json(encounter)));
    await expect(getGmEncounter(encounter.id)).resolves.toEqual(encounter);
  });

  it('creates a GM encounter with the shared request body', async () => {
    const body: CreateGmEncounterRequest = {
      name: encounter.name,
      teams: encounter.teams,
      participantTemplates: encounter.participantTemplates,
    };
    let captured: CreateGmEncounterRequest | null = null;
    server.use(http.post(`*${API_BASE_URL}/gm/encounters`, async ({ request }) => {
      captured = (await request.json()) as CreateGmEncounterRequest;
      return HttpResponse.json(encounter, { status: 201 });
    }));

    await expect(createGmEncounter(body)).resolves.toEqual(encounter);
    expect(captured).toEqual(body);
  });

  it('updates a GM encounter', async () => {
    server.use(http.put(`*${API_BASE_URL}/gm/encounters/${encounter.id}`, () => HttpResponse.json({ ...encounter, name: 'After' })));
    const updated = await updateGmEncounter(encounter.id, { name: 'After' });
    expect(updated.name).toBe('After');
  });

  it('deletes a GM encounter', async () => {
    server.use(http.delete(`*${API_BASE_URL}/gm/encounters/${encounter.id}`, () => new HttpResponse(null, { status: 204 })));
    await expect(deleteGmEncounter(encounter.id)).resolves.toBeUndefined();
  });
});
