import { Box, Button, MenuItem, Modal, Select, SelectChangeEvent, Typography } from '@mui/material';
import { useContext, useEffect, useState } from 'react';
import { fetchFiles, handleFileSelect } from '../../logic/utils';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import { AuthContext } from '../contexts/AuthContextProvider';
import { apiRequest } from '../../services/apiClient';
import { Character } from '../../types/Character';
import { useNavigate } from 'react-router-dom';
import { DriveFile } from '../../logic/utils/types';
import './CharacterFileSelector.css'; // Import the CSS file
import logger from '../../utils/logger';

// Helper function to identify character files
const isCharacterFile = (file: DriveFile) => {
    // Check for known non-character files
    if (file.name === 'userPreferences') {
        return false;
    }
    
    // Additional filtering criteria
    // Exclude any files that might start with underscores or periods (often system files)
    if (file.name.startsWith('_') || file.name.startsWith('.')) {
        return false;
    }
    
    // Exclude any files that don't appear to be character data
    // This is a simplistic check - expand with more criteria if needed
    if (file.name.toLowerCase().includes('config') || 
        file.name.toLowerCase().includes('settings') ||
        file.name.toLowerCase().includes('readme') ||
        file.name.toLowerCase().includes('backup')) {
        return false;
    }
    
    return true;
};

interface ApiCharSummary { id: string; name: string; species?: string | null; level?: number | null; }

const CharacterFileSelector = ({ open, setOpen }: { open: boolean, setOpen: (v: boolean) => void }) => {
    const { setCharacter, setSelectedFileId, selectedFileId } = useContext(ActiveCharacterContext);
    const { user: nativeUser } = useContext(NativeAuthContext);
    const { isSignedIn } = useContext(AuthContext);
    const useApi = !!(nativeUser && !isSignedIn);

    const [files, setFiles] = useState<DriveFile[]>([]);
    const [apiChars, setApiChars] = useState<ApiCharSummary[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const nav = useNavigate();

    useEffect(() => {
        if (!open) return;

        setIsLoading(true);

        if (useApi) {
            apiRequest<ApiCharSummary[]>('/characters')
                .then(chars => {
                    setApiChars(chars ?? []);
                })
                .catch(err => logger.error('Error fetching characters from API:', err))
                .finally(() => setIsLoading(false));
            return;
        }
        
        fetchFiles().then((fetchedFiles) => {
            // Filter to only include character files
            const characterFiles = fetchedFiles.filter(isCharacterFile);
            logger.debug("Filtered character files:", characterFiles);
            
            setFiles(characterFiles); // Set the filtered files in the state
            if (characterFiles.length > 0) {
                setSelectedFileId(characterFiles[0].id); // Set the first file as the default selected file
            }
            setIsLoading(false);
        }).catch(error => {
            logger.error("Error fetching character files:", error);
            setIsLoading(false);
        });
    }, [open, setSelectedFileId, useApi]);

    const handleFileSelectWrapper = (fileId: string) => {
        handleFileSelect(fileId, (loadedChar) => {
            setSelectedFileId(fileId);
            setCharacter(loadedChar);
        }).then(() => {
            nav('/characters');
            setOpen(false);
        });
    }

    const handleChange = (event: SelectChangeEvent<string>) => {
        const fileId = event.target.value as string;

        if (useApi) {
            // Load full character from API then switch to it
            apiRequest<Character>(`/characters/${fileId}`)
                .then(char => {
                    setSelectedFileId(fileId);
                    setCharacter(char);
                    nav('/characters');
                    setOpen(false);
                })
                .catch(err => logger.error('Error loading character from API:', err));
            return;
        }

        handleFileSelectWrapper(fileId);
    };

    return (
        <Modal
            open={open}
            onClose={() => setOpen(false)}
            aria-labelledby="load-character-modal-title"
        >
            <Box className="modal">
                <h2 id="load-character-modal-title">Load Character</h2>

                {isLoading ? (
                    <Typography sx={{ color: 'var(--ws-text-primary)', my: 2 }}>Loading characters...</Typography>
                ) : useApi ? (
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
                ) : files.length === 0 ? (
                    <Typography sx={{ color: 'var(--ws-text-primary)', my: 2 }}>No characters found</Typography>
                ) : (
                    <Select
                        className="select"
                        value={selectedFileId || ''}
                        onChange={handleChange}
                        sx={{
                            color: 'var(--ws-text-primary)',
                            '.MuiOutlinedInput-notchedOutline': {
                                borderColor: 'var(--ws-border-default)',
                            },
                            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                                borderColor: 'var(--ws-border-focus)',
                            },
                            '&:hover .MuiOutlinedInput-notchedOutline': {
                                borderColor: 'var(--ws-border-hover)',
                            },
                            '.MuiSvgIcon-root ': {
                                fill: "var(--ws-text-primary) !important",
                            }
                        }}
                        MenuProps={{
                            slotProps: {
                                paper: {
                                    sx: {
                                        bgcolor: 'var(--ws-bg-paper)',
                                        '& .MuiMenuItem-root': {
                                            color: 'var(--ws-text-primary)',
                                        },
                                    },
                                },
                            },
                        }}
                    >
                        {files.map((file: DriveFile) => (
                            <MenuItem key={file.id} value={file.id}>
                                {file.name}
                            </MenuItem>
                        ))}
                    </Select>
                )}
                <Button className="button" onClick={() => setOpen(false)}>Cancel</Button>
            </Box>
        </Modal>
    );
};

export default CharacterFileSelector;