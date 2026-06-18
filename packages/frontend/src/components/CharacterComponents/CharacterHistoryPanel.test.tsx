import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../../tests/setupTests.js';
import CharacterHistoryPanel from './CharacterHistoryPanel';
import { setAccessToken, API_BASE_URL } from '../../services/apiClient';
import type { LevelEvent, RollbackResponse } from '@wordsmith/shared';

beforeEach(() => {
    setAccessToken('test-token');
});

const event = (over: Partial<LevelEvent> = {}): LevelEvent => ({
    id: over.id ?? 'evt-1',
    characterId: 'c1',
    sequence: over.sequence ?? 1,
    kind: over.kind ?? 'XP_LEVEL_UP',
    summary: over.summary ?? 'Leveled 1 → 2',
    payload: over.payload ?? {},
    createdAt: over.createdAt ?? new Date().toISOString(),
});

describe('CharacterHistoryPanel', () => {
    it('renders the empty state when the character has no events', async () => {
        server.use(
            http.get(`*${API_BASE_URL}/characters/c1/level-events`, () => HttpResponse.json([])),
        );

        render(<CharacterHistoryPanel characterId="c1" onRollback={vi.fn()} />);

        expect(await screen.findByText(/no history yet/i)).toBeInTheDocument();
    });

    it('lists events newest-first with their summaries and rollback buttons', async () => {
        server.use(
            http.get(`*${API_BASE_URL}/characters/c1/level-events`, () =>
                HttpResponse.json([
                    event({ id: 'e3', sequence: 3, summary: 'Spent 4 growth' }),
                    event({ id: 'e2', sequence: 2, summary: 'Leveled 2 → 3' }),
                    event({ id: 'e1', sequence: 1, summary: 'Leveled 1 → 2' }),
                ]),
            ),
        );

        render(<CharacterHistoryPanel characterId="c1" onRollback={vi.fn()} />);

        const items = await screen.findAllByRole('listitem');
        expect(items).toHaveLength(3);
        expect(items[0]).toHaveTextContent('Spent 4 growth');
        expect(items[1]).toHaveTextContent('Leveled 2 → 3');
        expect(items[2]).toHaveTextContent('Leveled 1 → 2');

        const buttons = screen.getAllByRole('button', { name: /roll back to before this/i });
        expect(buttons).toHaveLength(3);
    });

    it('renders the error state when the list request fails', async () => {
        server.use(
            http.get(`*${API_BASE_URL}/characters/c1/level-events`, () =>
                HttpResponse.json({ error: { code: 'BOOM', message: 'broke' } }, { status: 500 }),
            ),
        );

        render(<CharacterHistoryPanel characterId="c1" onRollback={vi.fn()} />);

        expect(await screen.findByText(/failed to load history/i)).toBeInTheDocument();
    });

    it('calls the rollback API and onRollback after the user confirms', async () => {
        const user = userEvent.setup();
        const onRollback = vi.fn();
        let rollbackCalled = false;
        const rollbackResponse: RollbackResponse = {
            character: { id: 'c1', level: 1, xp: 3 },
            removedEvents: [event({ id: 'e2', sequence: 2, summary: 'Leveled 1 → 2' })],
        };

        server.use(
            http.get(`*${API_BASE_URL}/characters/c1/level-events`, () =>
                HttpResponse.json([event({ id: 'e2', sequence: 2, summary: 'Leveled 1 → 2' })]),
            ),
            http.post(`*${API_BASE_URL}/characters/c1/level-events/e2/rollback`, () => {
                rollbackCalled = true;
                return HttpResponse.json(rollbackResponse);
            }),
        );

        render(<CharacterHistoryPanel characterId="c1" onRollback={onRollback} />);

        const rollbackBtn = await screen.findByRole('button', { name: /roll back to before this/i });
        await user.click(rollbackBtn);

        // Confirm dialog appears.
        const confirmBtn = await screen.findByRole('button', { name: /^roll back$/i });
        await user.click(confirmBtn);

        await waitFor(() => expect(rollbackCalled).toBe(true));
        await waitFor(() => expect(onRollback).toHaveBeenCalledWith(rollbackResponse.character));
    });
});
