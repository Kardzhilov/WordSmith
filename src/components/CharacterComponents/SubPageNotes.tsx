import React, { useRef, useState } from 'react';
import { Accordion, AccordionSummary, AccordionDetails, TextField, Box, IconButton, Tooltip, Alert } from '@mui/material';
import { FaExpandAlt, FaPencilAlt, FaEye } from 'react-icons/fa';
import ReactMarkdown from 'react-markdown';
import { Character } from '../../types/Character';

interface SubPageNotesProps {
    character: Character;
    setCharacter: (character: Character) => void;
}

const SubPageNotes: React.FC<SubPageNotesProps> = ({ character, setCharacter }) => {
    const debounceTimeout = useRef<NodeJS.Timeout | null>(null);
    const [editMode, setEditMode] = useState<{ [key: string]: boolean }>({
        appearance: false,
        backstory: false,
        other: false,
    });

    const handleNoteChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>, noteType: string) => {
        const { value } = e.target;
        const updatedNotes = { ...character.notes, [noteType]: value };
        const updatedCharacter = { ...character, notes: updatedNotes };
        setCharacter(updatedCharacter);
        debounceSaveCharacter(updatedCharacter);
    };

    const debounceSaveCharacter = (updatedCharacter: Character) => {
        if (debounceTimeout.current) {
            clearTimeout(debounceTimeout.current);
        }
        debounceTimeout.current = setTimeout(() => {
            // Save character to backend or local storage
            console.log("Character saved:", updatedCharacter);
        }, 2000); // Adjust the delay as needed
    };

    const toggleEditMode = (noteType: string) => {
        setEditMode(prevEditMode => ({
            ...prevEditMode,
            [noteType]: !prevEditMode[noteType],
        }));
    };

    const renderNoteContent = (noteType: string, noteContent: string | undefined) => {
        if (editMode[noteType]) {
            return (
                <Box>
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <Tooltip title="Read Mode">
                            <IconButton onClick={() => toggleEditMode(noteType)}>
                                <FaEye />
                            </IconButton>
                        </Tooltip>
                    </Box>
                    <TextField
                        fullWidth
                        multiline
                        rows={4}
                        variant="outlined"
                        value={noteContent || ''}
                        onChange={(e) => handleNoteChange(e, noteType)}
                    />
                </Box>
            );
        } else {
            return (
                <Box>
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <Tooltip title="Edit">
                            <IconButton onClick={() => toggleEditMode(noteType)}>
                                <FaPencilAlt />
                            </IconButton>
                        </Tooltip>
                    </Box>
                    <ReactMarkdown>{noteContent || ''}</ReactMarkdown>
                </Box>
            );
        }
    };

    return (
        <Box sx={{ 
            width: '100%', 
            maxWidth: 'calc(100% - 20px)', 
            mx: 'auto' 
        }} className="subpage-content">
            <Accordion>
                <AccordionSummary expandIcon={<FaExpandAlt />}>
                    Appearance
                </AccordionSummary>
                <AccordionDetails>
                    {renderNoteContent('appearance', character.notes?.appearance)}
                </AccordionDetails>
            </Accordion>
            <Accordion>
                <AccordionSummary expandIcon={<FaExpandAlt />}>
                    Backstory
                </AccordionSummary>
                <AccordionDetails>
                    {renderNoteContent('backstory', character.notes?.backstory)}
                </AccordionDetails>
            </Accordion>
            <Accordion>
                <AccordionSummary expandIcon={<FaExpandAlt />}>
                    Other
                </AccordionSummary>
                <AccordionDetails>
                    {renderNoteContent('other', character.notes?.other)}
                </AccordionDetails>
            </Accordion>
            
            <Alert severity="info" sx={{ mt: 2, mb: 1 }}>
                Pro tip: Write your notes in Markdown format and switch to read mode to see them rendered with formatting.
            </Alert>
        </Box>
    );
};

export default SubPageNotes;
