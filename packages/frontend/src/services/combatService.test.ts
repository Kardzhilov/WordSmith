import { describe, it, expect, beforeEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../tests/setupTests.js';
import {
  saveCombatSession,
  loadCombatSession,
  deleteCombatSession,
  createCombatSession,
  addParticipantToCombat,
  updateParticipantInCombat,
  removeParticipantFromCombat,
  endCombatSession,
} from './combatService';
import { setAccessToken, API_BASE_URL } from './apiClient';
import type { CombatSession, InitiativeEntry } from '../types/Combat';

beforeEach(() => {
  setAccessToken('test-token');
});

const baseEntry = (id: string): InitiativeEntry => ({
  id,
  name: `Combatant-${id}`,
  type: 'monster',
  initiative: 10,
  isDown: false,
});

const baseSession = (overrides: Partial<CombatSession> = {}): CombatSession => ({
  id: 's1',
  round: 1,
  currentParticipantId: null,
  participants: [],
  isActive: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

describe('createCombatSession', () => {
  it('returns a fresh CombatSession with round=1, active, empty participants', () => {
    const s = createCombatSession();
    expect(s.id).toMatch(/[0-9a-f-]{36}/);
    expect(s.round).toBe(1);
    expect(s.isActive).toBe(true);
    expect(s.participants).toEqual([]);
    expect(s.currentParticipantId).toBeNull();
  });
});

describe('saveCombatSession + loadCombatSession (MSW)', () => {
  it('POSTs the session and GETs it back via MSW', async () => {
    let lastSaved: CombatSession | null = null;
    server.use(
      http.post(`*${API_BASE_URL}/combat`, async ({ request }) => {
        lastSaved = (await request.json()) as CombatSession;
        return HttpResponse.json(lastSaved);
      }),
      http.get(`*${API_BASE_URL}/combat`, () => HttpResponse.json(lastSaved)),
    );

    const session = baseSession({ round: 3 });
    await saveCombatSession(session);
    expect(lastSaved).toMatchObject({ round: 3 });
    const loaded = await loadCombatSession();
    expect(loaded?.round).toBe(3);
  });

  it('loadCombatSession returns null on error rather than throwing', async () => {
    server.use(
      http.get(`*${API_BASE_URL}/combat`, () =>
        HttpResponse.json(
          { error: { code: 'OOPS', message: 'broke' } },
          { status: 500 },
        ),
      ),
    );
    await expect(loadCombatSession()).resolves.toBeNull();
  });
});

describe('deleteCombatSession', () => {
  it('issues a DELETE to /combat', async () => {
    let called = 0;
    server.use(
      http.delete(`*${API_BASE_URL}/combat`, () => {
        called += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await deleteCombatSession();
    expect(called).toBe(1);
  });
});

describe('participant helpers — save through MSW', () => {
  it('addParticipantToCombat appends and POSTs', async () => {
    let lastSaved: { participants: InitiativeEntry[] } | null = null;
    server.use(
      http.post(`*${API_BASE_URL}/combat`, async ({ request }) => {
        lastSaved = (await request.json()) as typeof lastSaved;
        return HttpResponse.json(lastSaved);
      }),
    );
    const session = baseSession();
    const out = await addParticipantToCombat(session, baseEntry('p1'));
    expect(out.participants).toHaveLength(1);
    expect(lastSaved!.participants).toHaveLength(1);
  });

  it('updateParticipantInCombat replaces by id', async () => {
    server.use(
      http.post(`*${API_BASE_URL}/combat`, async ({ request }) => HttpResponse.json(await request.json())),
    );
    const session = baseSession({ participants: [baseEntry('p1'), baseEntry('p2')] });
    const out = await updateParticipantInCombat(session, {
      ...baseEntry('p2'),
      name: 'Renamed',
    });
    expect(out.participants.find((p) => p.id === 'p2')!.name).toBe('Renamed');
    expect(out.participants).toHaveLength(2);
  });

  it('removeParticipantFromCombat removes by id', async () => {
    server.use(
      http.post(`*${API_BASE_URL}/combat`, async ({ request }) => HttpResponse.json(await request.json())),
    );
    const session = baseSession({ participants: [baseEntry('p1'), baseEntry('p2')] });
    const out = await removeParticipantFromCombat(session, 'p1');
    expect(out.participants.map((p) => p.id)).toEqual(['p2']);
  });

  it('endCombatSession marks inactive then DELETEs the session', async () => {
    let savedBody: { isActive: boolean } | null = null;
    let deleted = false;
    server.use(
      http.post(`*${API_BASE_URL}/combat`, async ({ request }) => {
        savedBody = (await request.json()) as typeof savedBody;
        return HttpResponse.json(savedBody);
      }),
      http.delete(`*${API_BASE_URL}/combat`, () => {
        deleted = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await endCombatSession(baseSession({ isActive: true }));
    expect(savedBody!.isActive).toBe(false);
    expect(deleted).toBe(true);
  });
});
