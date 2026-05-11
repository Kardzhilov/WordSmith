import { useState, useCallback } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import type { SyncConflict } from '../../services/syncService';
import { resolveConflictKeepLocal, resolveConflictKeepServer } from '../../services/syncService';
import type { Character } from '../../types/Character';
import logger from '../../utils/logger';

interface SyncConflictDialogProps {
    conflicts: SyncConflict[];
    onResolved: () => void;
}

const SyncConflictDialog: React.FC<SyncConflictDialogProps> = ({ conflicts, onResolved }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [resolving, setResolving] = useState(false);

    const conflict = conflicts[currentIndex] as SyncConflict | undefined;

    const isCharacter = conflict?.queueEntry.store === 'characters';
    const localName = conflict
        ? (isCharacter ? (conflict.localData as Character).name : 'User Preferences')
        : '';
    const serverName = conflict
        ? (isCharacter ? (conflict.driveData as Character).name : 'User Preferences')
        : '';

    const advance = useCallback(() => {
        if (currentIndex + 1 < conflicts.length) {
            setCurrentIndex(prev => prev + 1);
        } else {
            onResolved();
        }
    }, [currentIndex, conflicts.length, onResolved]);

    const handleKeepLocal = useCallback(async () => {
        if (!conflict) return;
        setResolving(true);
        try {
            await resolveConflictKeepLocal(conflict);
            advance();
        } catch (err) {
            logger.error('Failed to resolve conflict (keep local):', err);
        } finally {
            setResolving(false);
        }
    }, [conflict, advance]);

    const handleKeepServer = useCallback(async () => {
        if (!conflict) return;
        setResolving(true);
        try {
            await resolveConflictKeepServer(conflict);
            advance();
        } catch (err) {
            logger.error('Failed to resolve conflict (keep server):', err);
        } finally {
            setResolving(false);
        }
    }, [conflict, advance]);

    if (!conflict) return null;

    return (
        <Dialog open={conflicts.length > 0} maxWidth="sm" fullWidth>
            <DialogTitle>Sync Conflict</DialogTitle>
            <DialogContent>
                <Typography variant="body1" gutterBottom>
                    <strong>{localName || serverName}</strong> was modified elsewhere while you were offline.
                </Typography>

                {conflicts.length > 1 && (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Conflict {currentIndex + 1} of {conflicts.length}
                    </Typography>
                )}

                <Divider sx={{ my: 2 }} />

                <Box sx={{ display: 'flex', gap: 2 }}>
                    <Box sx={{ flex: 1 }}>
                        <Typography variant="subtitle2" color="primary" gutterBottom>
                            Your version (offline edits)
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Saved locally: {new Date(conflict.queueEntry.timestamp).toLocaleString()}
                        </Typography>
                    </Box>
                    <Box sx={{ flex: 1 }}>
                        <Typography variant="subtitle2" color="secondary" gutterBottom>
                            Server version (Google Drive)
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Modified: {new Date(conflict.driveModifiedTime).toLocaleString()}
                        </Typography>
                    </Box>
                </Box>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button onClick={handleKeepServer} disabled={resolving} color="secondary">
                    Keep server version
                </Button>
                <Button onClick={handleKeepLocal} disabled={resolving} variant="contained" color="primary">
                    Keep my changes
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default SyncConflictDialog;
