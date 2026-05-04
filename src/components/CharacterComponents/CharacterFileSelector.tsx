import { Box, Button, MenuItem, Modal, Select, SelectChangeEvent, Typography } from '@mui/material';
import { useContext, useEffect, useState } from 'react';
import { fetchFiles, handleFileSelect } from '../../logic/utils';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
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

const CharacterFileSelector = ({ open, setOpen }: { open: boolean, setOpen: (v: boolean) => void }) => {
    const { setCharacter, setSelectedFileId, selectedFileId } = useContext(ActiveCharacterContext);
    const [files, setFiles] = useState<DriveFile[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const nav = useNavigate();

    useEffect(() => {
        if (!open) return;
        
        setIsLoading(true);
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
    }, [open, setSelectedFileId]);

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
        // setSelectedFile(fileId);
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