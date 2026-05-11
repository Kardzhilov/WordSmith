import {
    Box, Button, CircularProgress, Dialog, DialogActions, DialogContent,
    DialogContentText, DialogTitle, Divider, IconButton, List, ListItem,
    ListItemButton, ListItemText, Modal, Tooltip, Typography
} from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import { useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import { AuthContext } from '../contexts/AuthContextProvider';
import { apiRequest } from '../../services/apiClient';
import { fetchFiles, handleFileSelect, deleteFile } from '../../logic/utils';
import { Character } from '../../types/Character';
import { DriveFile } from '../../logic/utils/types';
import logger from '../../utils/logger';

interface CharEntry {
    id: string;
    name: string;
    species?: string | null;
    level?: number | null;
}

const isCharacterFile = (file: DriveFile) =>
    file.name !== 'userPreferences' &&
    !file.name.startsWith('_') &&
    !file.name.startsWith('.') &&
    !['config', 'settings', 'readme', 'backup'].some(kw => file.name.toLowerCase().includes(kw));

const ManageCharactersModal = ({
    open,
    setOpen,
}: {
    open: boolean;
    setOpen: (v: boolean) => void;
}) => {
    const { setCharacter, setSelectedFileId, selectedFileId, setCharacterToDefault, setIsCreatingNewCharacter } =
        useContext(ActiveCharacterContext);
    const { user: nativeUser } = useContext(NativeAuthContext);
    const { isSignedIn } = useContext(AuthContext);
    const useApi = !!(nativeUser && !isSignedIn);

    const [chars, setChars] = useState<CharEntry[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<CharEntry | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const nav = useNavigate();

    const loadList = useCallback(async () => {
        setIsLoading(true);
        try {
            if (useApi) {
                const list = await apiRequest<CharEntry[]>('/characters');
                setChars(list ?? []);
            } else {
                const files = await fetchFiles();
                setChars(
                    files
                        .filter(isCharacterFile)
                        .map((f: DriveFile) => ({ id: f.id, name: f.name }))
                );
            }
        } catch (err) {
            logger.error('ManageCharactersModal: failed to load character list', err);
        } finally {
            setIsLoading(false);
        }
    }, [useApi]);

    useEffect(() => {
        if (open) loadList();
    }, [open, loadList]);

    const handleSelect = async (entry: CharEntry) => {
        if (entry.id === selectedFileId) return; // already active
        try {
            if (useApi) {
                const loaded = await apiRequest<Character>(`/characters/${entry.id}`);
                setSelectedFileId(entry.id);
                setCharacter(loaded);
            } else {
                await handleFileSelect(entry.id, (loadedChar) => {
                    setSelectedFileId(entry.id);
                    setCharacter(loadedChar);
                });
            }
            nav('/characters');
            setOpen(false);
        } catch (err) {
            logger.error('ManageCharactersModal: failed to load character', err);
        }
    };

    const handleNewCharacter = () => {
        setIsCreatingNewCharacter(true);
        setCharacterToDefault();
        setOpen(false);
        nav('/characters');
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        setIsDeleting(true);
        try {
            if (useApi) {
                await apiRequest(`/characters/${deleteTarget.id}`, { method: 'DELETE' });
            } else {
                await deleteFile(deleteTarget.id);
            }
            // If we deleted the active character, reset to new character state
            if (deleteTarget.id === selectedFileId) {
                setIsCreatingNewCharacter(true);
                setCharacterToDefault();
                setOpen(false);
                nav('/characters');
            }
            setDeleteTarget(null);
            await loadList();
        } catch (err) {
            logger.error('ManageCharactersModal: failed to delete character', err);
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <>
            <Modal
                open={open}
                onClose={() => setOpen(false)}
                aria-labelledby="manage-chars-title"
            >
                <Box
                    sx={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        width: { xs: '90vw', sm: 420 },
                        maxHeight: '80vh',
                        bgcolor: 'var(--ws-bg-paper)',
                        color: 'var(--ws-text-primary)',
                        borderRadius: 2,
                        boxShadow: 24,
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden',
                    }}
                >
                    <Box sx={{ p: 3, pb: 1 }}>
                        <Typography id="manage-chars-title" variant="h6">
                            Manage Characters
                        </Typography>
                    </Box>
                    <Divider sx={{ borderColor: 'var(--ws-border-default)' }} />

                    <Box sx={{ overflowY: 'auto', flex: 1 }}>
                        {isLoading ? (
                            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                                <CircularProgress size={32} />
                            </Box>
                        ) : chars.length === 0 ? (
                            <Typography sx={{ p: 3, color: 'var(--ws-text-secondary)' }}>
                                No characters found.
                            </Typography>
                        ) : (
                            <List disablePadding>
                                {chars.map((c, i) => {
                                    const isActive = c.id === selectedFileId;
                                    return (
                                        <ListItem
                                            key={c.id}
                                            disablePadding
                                            divider={i < chars.length - 1}
                                            secondaryAction={
                                                <Tooltip title="Delete character">
                                                    <IconButton
                                                        edge="end"
                                                        aria-label={`Delete ${c.name}`}
                                                        onClick={() => setDeleteTarget(c)}
                                                        sx={{ color: 'var(--ws-text-secondary)' }}
                                                    >
                                                        <DeleteIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            }
                                        >
                                            <ListItemButton
                                                onClick={() => handleSelect(c)}
                                                sx={{
                                                    bgcolor: isActive
                                                        ? 'var(--ws-bg-highlight, rgba(255,255,255,0.08))'
                                                        : 'transparent',
                                                    '&:hover': {
                                                        bgcolor: 'var(--ws-bg-hover, rgba(255,255,255,0.06))',
                                                    },
                                                    pr: 6, // room for delete icon
                                                }}
                                            >
                                                {isActive && (
                                                    <CheckIcon
                                                        fontSize="small"
                                                        sx={{ mr: 1, color: 'var(--ws-color-success, #4caf50)', flexShrink: 0 }}
                                                    />
                                                )}
                                                <ListItemText
                                                    primary={
                                                        <Typography
                                                            variant="body1"
                                                            sx={{
                                                                fontWeight: isActive ? 700 : 400,
                                                                color: 'var(--ws-text-primary)',
                                                            }}
                                                        >
                                                            {c.name}
                                                        </Typography>
                                                    }
                                                    secondary={
                                                        (c.species || c.level) ? (
                                                            <Typography variant="caption" sx={{ color: 'var(--ws-text-secondary)' }}>
                                                                {[c.species, c.level ? `Lv. ${c.level}` : null]
                                                                    .filter(Boolean)
                                                                    .join(' · ')}
                                                            </Typography>
                                                        ) : null
                                                    }
                                                    sx={{ pl: isActive ? 0 : 3.5 }} // align text with check icon width
                                                />
                                            </ListItemButton>
                                        </ListItem>
                                    );
                                })}
                            </List>
                        )}
                    </Box>

                    <Divider sx={{ borderColor: 'var(--ws-border-default)' }} />
                    <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Button
                            startIcon={<AddIcon />}
                            variant="outlined"
                            onClick={handleNewCharacter}
                            sx={{ color: 'var(--ws-text-primary)', borderColor: 'var(--ws-border-default)' }}
                        >
                            New Character
                        </Button>
                        <Button onClick={() => setOpen(false)} sx={{ color: 'var(--ws-text-secondary)' }}>
                            Close
                        </Button>
                    </Box>
                </Box>
            </Modal>

            {/* Delete confirmation dialog */}
            <Dialog
                open={!!deleteTarget}
                onClose={() => !isDeleting && setDeleteTarget(null)}
                aria-labelledby="delete-char-dialog-title"
            >
                <DialogTitle id="delete-char-dialog-title">Delete Character?</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        Are you sure you want to permanently delete{' '}
                        <strong>{deleteTarget?.name}</strong>? This cannot be undone.
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button
                        onClick={() => setDeleteTarget(null)}
                        disabled={isDeleting}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={confirmDelete}
                        color="error"
                        variant="contained"
                        disabled={isDeleting}
                        startIcon={isDeleting ? <CircularProgress size={16} /> : undefined}
                    >
                        Delete
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
};

export default ManageCharactersModal;
