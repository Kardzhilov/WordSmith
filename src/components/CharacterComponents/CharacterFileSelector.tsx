import { Box, Button, MenuItem, Modal, Select, SelectChangeEvent } from '@mui/material';
import { useContext, useEffect, useState } from 'react';
import { fetchFiles, handleFileSelect } from '../../logic/utils/gapiUtils';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import { useNavigate } from 'react-router-dom';
import './CharacterFileSelector.css'; // Import the CSS file

const CharacterFileSelector = ({ open, setOpen }: { open: boolean, setOpen: (v: boolean) => void }) => {
    const { setCharacter, setSelectedFileId, selectedFileId } = useContext(ActiveCharacterContext);
    const [files, setFiles] = useState<any>([]);
    const [selectedFile, setSelectedFile] = useState<string>("");
    const nav = useNavigate();

    useEffect(() => {
        if (!open) return;
        fetchFiles().then((fetchedFiles) => {
            setFiles(fetchedFiles); // Set the fetched files in the state
            if (fetchedFiles.length > 0) {
                setSelectedFileId(fetchedFiles[0].id); // Set the first file as the default selected file
            }
        });
    }, [open]);

    const handleFileSelectWrapper = (fileId: string) => {
        setSelectedFileId(fileId);
        handleFileSelect(fileId, setCharacter).then(() => {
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
            aria-labelledby="load-character-modal"
            aria-describedby="load-character-modal"
        >
            <Box className="modal">
                <h2 id="load-character-modal">Load Character</h2>

                <Select
                    className="select"
                    value={selectedFileId || ''}
                    onChange={handleChange}
                    sx={{
                        color: 'white', // Font color before opening
                        '.MuiOutlinedInput-notchedOutline': {
                            borderColor: 'white',
                        },
                        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                            borderColor: 'white',
                        },
                        '&:hover .MuiOutlinedInput-notchedOutline': {
                            borderColor: 'white',
                        },
                        '.MuiSvgIcon-root ': {
                            fill: "white !important",
                        }
                    }}
                    MenuProps={{
                        PaperProps: {
                            sx: {
                                bgcolor: 'white',
                                '& .MuiMenuItem-root': {
                                    color: 'black', // Font color for dropdown items
                                },
                            },
                        },
                    }}
                >
                    {files && files.map((file: any) => (
                        <MenuItem key={file.id} value={file.id}>
                            {file.name}
                        </MenuItem>
                    ))}
                </Select>
                <Button className="button" onClick={() => setOpen(false)}>Cancel</Button>
            </Box>
        </Modal>
    );
};

export default CharacterFileSelector;