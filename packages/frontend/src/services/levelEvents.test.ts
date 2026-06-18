import { describe, it, expect, beforeEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../tests/setupTests.js';
import { setAccessToken, API_BASE_URL } from './apiClient';
import {
    recordXpLevelUp,
    recordGrowthSpend,
    listLevelEvents,
    rollbackToEvent,
} from './levelEvents';
import type { Character } from '../types/Character';
import type { CreateLevelEventRequest, LevelEvent, RollbackResponse } from '@wordsmith/shared';

beforeEach(() => {
    setAccessToken('test-token');
});

const baseChar = (overrides: Partial<Character> = {}): Character => ({
    id: 'c1',
    name: 'Hero',
    species: 'Human',
    level: 1,
    xp: 0,
    growth: 0,
    growthGain: 1,
    age: 25,
    currentHealth: 10,
    maxHealth: 10,
    defense: 0,
    regenerationRate: 0,
    currentStamina: 10,
    maxStamina: 10,
    speed: 30,
    shield: false,
    words: ['', '', ''],
    wordsNum: 3,
    favAbility: false,
    interjections: 0,
    vitalityChecks: [],
    updatedAt: '2026-06-18T12:00:00.000Z',
    ...overrides,
});

describe('recordXpLevelUp', () => {
    it('posts the before snapshot of XP-related fields and returns the persisted event', async () => {
        const before = baseChar({ level: 1, xp: 3, growth: 0, wordsNum: 3, words: ['a', 'b', 'c'] });
        const after = baseChar({ level: 2, xp: 0, growth: 1, wordsNum: 5, words: ['a', 'b', 'c', '', ''] });

        let captured: CreateLevelEventRequest | null = null;
        server.use(
            http.post(`*${API_BASE_URL}/characters/${before.id!}/level-events`, async ({ request }) => {
                captured = (await request.json()) as CreateLevelEventRequest;
                return HttpResponse.json({
                    id: 'evt-1',
                    characterId: before.id!,
                    sequence: 1,
                    kind: captured.kind,
                    summary: captured.summary,
                    payload: captured.payload,
                    createdAt: new Date().toISOString(),
                } satisfies LevelEvent, { status: 201 });
            }),
        );

        const event = await recordXpLevelUp(before, after);

        expect(captured).toBeTruthy();
        expect(captured!.kind).toBe('XP_LEVEL_UP');
        expect(captured!.summary).toContain('1');
        expect(captured!.summary).toContain('2');
        expect(captured!.characterUpdatedAt).toBe(before.updatedAt);
        expect(captured!.beforeSnapshot).toMatchObject({
            level: 1,
            xp: 3,
            growth: 0,
            wordsNum: 3,
            words: ['a', 'b', 'c'],
            favAbility: false,
            interjections: 0,
        });
        expect(event!.sequence).toBe(1);
    });

    it('returns null and does not POST when no level change occurred', async () => {
        const before = baseChar({ level: 1, xp: 1 });
        const after = baseChar({ level: 1, xp: 2 });

        let posted = false;
        server.use(
            http.post(`*${API_BASE_URL}/characters/${before.id}/level-events`, () => {
                posted = true;
                return HttpResponse.json({}, { status: 201 });
            }),
        );

        const event = await recordXpLevelUp(before, after);
        expect(event).toBeNull();
        expect(posted).toBe(false);
    });
});

describe('recordGrowthSpend', () => {
    it('posts a snapshot of growth-spend-affected fields', async () => {
        const before = baseChar({ growth: 8, maxHealth: 10, currentHealth: 10, defense: 40, speed: 30 });
        const after = baseChar({ growth: 5, maxHealth: 15, currentHealth: 15, defense: 40, speed: 30 });

        let captured: CreateLevelEventRequest | null = null;
        server.use(
            http.post(`*${API_BASE_URL}/characters/${before.id!}/level-events`, async ({ request }) => {
                captured = (await request.json()) as CreateLevelEventRequest;
                return HttpResponse.json({
                    id: 'evt-2',
                    characterId: before.id!,
                    sequence: 2,
                    kind: captured.kind,
                    summary: captured.summary,
                    payload: captured.payload,
                    createdAt: new Date().toISOString(),
                } satisfies LevelEvent, { status: 201 });
            }),
        );

        const event = await recordGrowthSpend(before, after);

        expect(captured).toBeTruthy();
        expect(captured!.kind).toBe('GROWTH_SPEND');
        expect(captured!.beforeSnapshot).toMatchObject({
            growth: 8,
            maxHealth: 10,
            currentHealth: 10,
            defense: 40,
            speed: 30,
            maxStamina: 10,
            currentStamina: 10,
            regenerationRate: 0,
        });
        expect(event!.sequence).toBe(2);
    });

    it('returns null and does not POST when growth did not change', async () => {
        const before = baseChar({ growth: 5, maxHealth: 10 });
        const after = baseChar({ growth: 5, maxHealth: 10 });

        let posted = false;
        server.use(
            http.post(`*${API_BASE_URL}/characters/${before.id}/level-events`, () => {
                posted = true;
                return HttpResponse.json({}, { status: 201 });
            }),
        );

        const event = await recordGrowthSpend(before, after);
        expect(event).toBeNull();
        expect(posted).toBe(false);
    });
});

describe('listLevelEvents', () => {
    it('GETs the events list for the character', async () => {
        const events: LevelEvent[] = [
            { id: 'a', characterId: 'c1', sequence: 2, kind: 'XP_LEVEL_UP', summary: 's2', payload: {}, createdAt: 't' },
            { id: 'b', characterId: 'c1', sequence: 1, kind: 'XP_LEVEL_UP', summary: 's1', payload: {}, createdAt: 't' },
        ];
        server.use(
            http.get(`*${API_BASE_URL}/characters/c1/level-events`, () => HttpResponse.json(events)),
        );

        const result = await listLevelEvents('c1');
        expect(result).toEqual(events);
    });
});

describe('rollbackToEvent', () => {
    it('POSTs to the rollback endpoint and returns the rollback response', async () => {
        const response: RollbackResponse = {
            character: { id: 'c1', level: 1, xp: 3 },
            removedEvents: [
                { id: 'b', characterId: 'c1', sequence: 1, kind: 'XP_LEVEL_UP', summary: 's1', payload: {}, createdAt: 't' },
            ],
        };
        server.use(
            http.post(`*${API_BASE_URL}/characters/c1/level-events/evt-1/rollback`, () => HttpResponse.json(response)),
        );

        const result = await rollbackToEvent('c1', 'evt-1');
        expect(result).toEqual(response);
    });
});
