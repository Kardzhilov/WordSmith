import { useCallback, useEffect, useState } from 'react';
import {
    Box,
    Button,
    CircularProgress,
    List,
    ListItem,
    Modal,
    Typography,
} from '@mui/material';
import { listLevelEvents, rollbackToEvent } from '../../services/levelEvents';
import type { LevelEvent } from '@wordsmith/shared';
import logger from '../../utils/logger';

interface CharacterHistoryPanelProps {
    characterId: string;
    /** Called with the rolled-back character so the parent can hydrate state. */
    onRollback: (character: unknown) => void;
}

type LoadState = 'loading' | 'ready' | 'error';

function formatTimestamp(iso: string): string {
    try {
        const d = new Date(iso);
        return d.toLocaleString();
    } catch {
        return iso;
    }
}

const CharacterHistoryPanel = ({ characterId, onRollback }: CharacterHistoryPanelProps) => {
    const [events, setEvents] = useState<LevelEvent[]>([]);
    const [state, setState] = useState<LoadState>('loading');
    const [targetEvent, setTargetEvent] = useState<LevelEvent | null>(null);
    const [rollbackError, setRollbackError] = useState<string | null>(null);
    const [rollingBack, setRollingBack] = useState(false);

    const load = useCallback(async () => {
        setState('loading');
        try {
            const list = await listLevelEvents(characterId);
            setEvents(list);
            setState('ready');
        } catch (err: unknown) {
            logger.error('Failed to load level event history:', err);
            setState('error');
        }
    }, [characterId]);

    useEffect(() => {
        void load();
    }, [load]);

    const handleConfirmRollback = useCallback(async () => {
        if (!targetEvent) return;
        setRollingBack(true);
        setRollbackError(null);
        try {
            const result = await rollbackToEvent(characterId, targetEvent.id);
            onRollback(result.character);
            setTargetEvent(null);
            await load();
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Rollback failed';
            setRollbackError(message);
        } finally {
            setRollingBack(false);
        }
    }, [characterId, targetEvent, onRollback, load]);

    if (state === 'loading') {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
                <CircularProgress size={24} aria-label="Loading level-up history" />
            </Box>
        );
    }

    if (state === 'error') {
        return (
            <Box sx={{ py: 2 }}>
                <Typography color="error">Failed to load history.</Typography>
                <Button onClick={() => void load()} size="small" sx={{ mt: 1 }}>
                    Retry
                </Button>
            </Box>
        );
    }

    if (events.length === 0) {
        return (
            <Box sx={{ py: 2 }}>
                <Typography color="text.secondary">No history yet.</Typography>
                <Typography variant="caption" color="text.secondary">
                    Level-ups and growth-point spends will appear here so you can roll them back.
                </Typography>
            </Box>
        );
    }

    const laterCount = targetEvent
        ? events.filter((e) => e.sequence > targetEvent.sequence).length
        : 0;

    return (
        <>
            <List dense disablePadding>
                {events.map((evt) => (
                    <ListItem
                        key={evt.id}
                        divider
                        sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}
                    >
                        <Box>
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                {evt.summary}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                {formatTimestamp(evt.createdAt)}
                            </Typography>
                        </Box>
                        <Button
                            size="small"
                            variant="outlined"
                            color="warning"
                            onClick={() => setTargetEvent(evt)}
                        >
                            Roll back to before this
                        </Button>
                    </ListItem>
                ))}
            </List>

            <Modal
                open={targetEvent !== null}
                onClose={() => (!rollingBack ? setTargetEvent(null) : undefined)}
                aria-labelledby="rollback-dialog-title"
            >
                <Box
                    sx={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        width: 'min(420px, 90vw)',
                        bgcolor: 'background.paper',
                        border: '2px solid var(--ws-border-strong)',
                        boxShadow: 24,
                        p: 3,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                    }}
                >
                    <Typography id="rollback-dialog-title" variant="h6" component="h2">
                        Confirm rollback
                    </Typography>
                    <Typography variant="body2">
                        Roll back to <strong>{targetEvent?.summary}</strong>?
                        {laterCount > 0 && (
                            <>
                                {' '}This will discard {laterCount} later{' '}
                                {laterCount === 1 ? 'change' : 'changes'} permanently.
                            </>
                        )}
                    </Typography>
                    {rollbackError && (
                        <Typography color="error" role="alert">
                            {rollbackError}
                        </Typography>
                    )}
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                        <Button onClick={() => setTargetEvent(null)} disabled={rollingBack}>
                            Cancel
                        </Button>
                        <Button
                            onClick={() => void handleConfirmRollback()}
                            color="warning"
                            variant="contained"
                            disabled={rollingBack}
                        >
                            Roll back
                        </Button>
                    </Box>
                </Box>
            </Modal>
        </>
    );
};

export default CharacterHistoryPanel;
