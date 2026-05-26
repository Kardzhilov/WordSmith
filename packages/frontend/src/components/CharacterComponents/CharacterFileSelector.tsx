import { Box, Button, MenuItem, Modal, Select, SelectChangeEvent, Typography } from '@mui/material';
import { useContext, useEffect, useState } from 'react';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import { apiRequest } from '../../services/apiClient';
import { Character } from '../../types/Character';
import { useNavigate } from 'react-router-dom';
import './CharacterFileSelector.css'; // Import the CSS file
import logger from '../../utils/logger';

interface ApiCharSummary { id: string; name: string; species?: string | null; level?: number | null; }

const CharacterFileSelector = ({ open, setOpen }: { open: boolean, setOpen: (v: boolean) => void }) => {
    const { setCharacter, setSelectedFileId, selectedFileId } = useContext(ActiveCharacterContext);
    const { user: nativeUser } = useContext(NativeAuthContext);

    const [apiChars, setApiChars] = useState<ApiCharSummary[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const nav = useNavigate();

    useEffect(() => {
        if (!open) return;

        setIsLoading(true);

        apiRequest<ApiCharSummary[]>('/characters')
            .then(chars => {
                setApiChars(chars ?? []);
                if (chars && chars.length > 0 && !selectedFileId) {
                    setSelectedFileId(chars[0].id);
                }
            })
            .catch(err => logger.error('Error fetching characters from API:', err))
            .finally(() => setIsLoading(false));
    }, [open, selectedFileId, setSelectedFileId]);

    const handleChange = (event: SelectChangeEvent<string>) => {
        const fileId = event.target.value as string;

        apiRequest<Character>(`/characters/${fileId}`)
            .then(char => {
                setSelectedFileId(fileId);
                setCharacter(char);
                nav('/characters');
                setOpen(false);
            })
            .catch(err => logger.error('Error loading character from API:', err));
    };

    return (
        <Modal
            open={open}
            onClose={() => setOpen(false)}
            aria-labelledby="load-character-modal-title"
        >
            <Box className="modal">
                <h2 id="load-character-modal-title">Load Character</h2>

                {!nativeUser ? (
                    <Typography sx={{ color: 'var(--ws-text-primary)', my: 2 }}>Sign in to load characters.</Typography>
                ) : isLoading ? (
                    <Typography sx={{ color: 'var(--ws-text-primary)', my: 2 }}>Loading characters...</Typography>
                ) : (
                    apiChars.length === 0 ? (
                        <Typography sx={{ color: 'var(--ws-text-primary)', my: 2 }}>No characters found</Typography>
                    ) : (
                        <Select
                            className="select"
                            value={selectedFileId || ''}
                            onChange={handleChange}
                            sx={{
                                color: 'var(--ws-text-primary)',
                                '.MuiOutlinedInput-notchedOutline': { borderColor: 'var(--ws-border-default)' },
                                '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--ws-border-focus)' },
                                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--ws-border-hover)' },
                                '.MuiSvgIcon-root ': { fill: 'var(--ws-text-primary) !important' },
                            }}
                            MenuProps={{ slotProps: { paper: { sx: { bgcolor: 'var(--ws-bg-paper)', '& .MuiMenuItem-root': { color: 'var(--ws-text-primary)' } } } } }}
                        >
                            {apiChars.map(c => (
                                <MenuItem key={c.id} value={c.id}>
                                    {c.name}{c.species ? ` (${c.species})` : ''}{c.level ? ` — Lv.${c.level}` : ''}
                                </MenuItem>
                            ))}
                        </Select>
                    )
                )}
                <Button className="button" onClick={() => setOpen(false)}>Cancel</Button>
            </Box>
        </Modal>
    );
};

export default CharacterFileSelector;