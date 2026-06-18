import type {
    CreateLevelEventRequest,
    LevelEvent,
    LevelEventKind,
    RollbackResponse,
} from '@wordsmith/shared';
import type { Character } from '../types/Character';
import { apiRequest } from './apiClient';

/**
 * Fields the recorder captures for each event kind. Keep in sync with
 * `ROLLBACK_FIELDS` in packages/backend/src/lib/levelEventRollback.ts.
 */
const XP_LEVEL_UP_FIELDS = [
    'level',
    'xp',
    'growth',
    'wordsNum',
    'words',
    'favAbility',
    'interjections',
    'modifiers',
] as const;

const GROWTH_SPEND_FIELDS = [
    'growth',
    'maxHealth',
    'currentHealth',
    'maxStamina',
    'currentStamina',
    'defense',
    'regenerationRate',
    'speed',
] as const;

function snapshotOf<K extends keyof Character>(
    character: Character,
    fields: readonly K[],
): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const f of fields) {
        out[f as string] = character[f];
    }
    return out;
}

async function postEvent(
    characterId: string,
    body: CreateLevelEventRequest,
): Promise<LevelEvent> {
    return apiRequest<LevelEvent>(`/characters/${characterId}/level-events`, {
        method: 'POST',
        body,
    });
}

/**
 * Record an XP level-up event for the transition `before` → `after`. Returns
 * `null` when no level change occurred (caller does not need a no-op event).
 */
export async function recordXpLevelUp(
    before: Character,
    after: Character,
): Promise<LevelEvent | null> {
    if (!before.id) return null;
    if ((before.level ?? 0) === (after.level ?? 0)) return null;

    const body: CreateLevelEventRequest = {
        kind: 'XP_LEVEL_UP',
        summary: `Leveled ${before.level} → ${after.level}`,
        payload: {
            fromLevel: before.level,
            toLevel: after.level,
            xpConsumed: Math.max(0, (before.xp ?? 0) - (after.xp ?? 0)),
        },
        beforeSnapshot: snapshotOf(before, XP_LEVEL_UP_FIELDS),
        characterUpdatedAt: before.updatedAt ?? new Date().toISOString(),
    };
    return postEvent(before.id, body);
}

/**
 * Record a growth-point spend event. Returns `null` when no growth was actually
 * spent (caller did nothing).
 */
export async function recordGrowthSpend(
    before: Character,
    after: Character,
): Promise<LevelEvent | null> {
    if (!before.id) return null;
    const spent = (before.growth ?? 0) - (after.growth ?? 0);
    if (spent <= 0) return null;

    const body: CreateLevelEventRequest = {
        kind: 'GROWTH_SPEND',
        summary: `Spent ${spent} growth`,
        payload: { growthSpent: spent },
        beforeSnapshot: snapshotOf(before, GROWTH_SPEND_FIELDS),
        characterUpdatedAt: before.updatedAt ?? new Date().toISOString(),
    };
    return postEvent(before.id, body);
}

export async function listLevelEvents(characterId: string): Promise<LevelEvent[]> {
    return apiRequest<LevelEvent[]>(`/characters/${characterId}/level-events`);
}

export async function rollbackToEvent(
    characterId: string,
    eventId: string,
): Promise<RollbackResponse> {
    return apiRequest<RollbackResponse>(
        `/characters/${characterId}/level-events/${eventId}/rollback`,
        { method: 'POST', body: {} },
    );
}

export type { LevelEvent, LevelEventKind, RollbackResponse };
