import React from 'react';
import { Box, TextField, Button, Paper, Accordion, AccordionSummary, AccordionDetails, Typography, Checkbox, Modal } from '@mui/material';
import { FaExpandAlt } from 'react-icons/fa';
import { Creature } from '../../../types/Creature';

interface CreaturesListProps {
    creatures: Creature[];
    expanded: number | false;
    selectedCreatures: number[];
    multiDeleteMode: boolean;
    isModalOpen: boolean;
    creaturesToDelete: number[];
    onAddCreature: () => void;
    onToggleMultiDeleteMode: () => void;
    onAccordionChange: (index: number) => (event: React.SyntheticEvent, isExpanded: boolean) => void;
    onSelectCreature: (index: number) => void;
    onCreatureChange: (index: number, field: keyof Creature, value: string | number | boolean) => void;
    onRemoveCreature: (index: number) => void;
    onCloseModal: () => void;
    onConfirmRemoveCreatures: () => void;
}

const CreaturesList: React.FC<CreaturesListProps> = ({
    creatures,
    expanded,
    selectedCreatures,
    multiDeleteMode,
    isModalOpen,
    creaturesToDelete,
    onAddCreature,
    onToggleMultiDeleteMode,
    onAccordionChange,
    onSelectCreature,
    onCreatureChange,
    onRemoveCreature,
    onCloseModal,
    onConfirmRemoveCreatures
}) => {
    const modalStyle = {
        position: 'absolute' as 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 400,
        bgcolor: 'background.paper',
        border: '2px solid #000',
        boxShadow: 24,
        p: 4,
    };

    return (
        <>
            <Button onClick={onAddCreature}>Add Creature</Button>
            <Button onClick={onToggleMultiDeleteMode} color={multiDeleteMode ? "secondary" : "primary"}>
                {multiDeleteMode ? (selectedCreatures.length === 0 ? "Cancel" : "Delete Selected") : "Multi Delete"}
            </Button>
            
            {/* Creatures */}
            {creatures.map((creature, index) => (
                <Box key={index} sx={{ display: 'flex', alignItems: 'center' }}>
                    {multiDeleteMode && (
                        <Checkbox
                            checked={selectedCreatures.includes(index)}
                            onChange={() => onSelectCreature(index)}
                        />
                    )}
                    <Accordion expanded={expanded === index} onChange={onAccordionChange(index)} sx={{ flexGrow: 1 }}>
                        <AccordionSummary expandIcon={<FaExpandAlt />}>
                            <Typography sx={{ width: '33%', flexShrink: 0 }}>
                                {creature.name || "Creature Name"}
                            </Typography>
                            <Typography sx={{ color: 'text.secondary' }}>
                                {creature.count !== 1 && `Count: ${creature.count}`}
                            </Typography>
                        </AccordionSummary>
                        <AccordionDetails>
                            <Paper sx={{ display: 'flex', flexDirection: 'column', mb: 2, p: 2 }}>
                                <TextField 
                                    label="Name" 
                                    value={creature.name} 
                                    onChange={(e) => onCreatureChange(index, 'name', e.target.value)} 
                                    fullWidth 
                                    margin="dense" 
                                />
                                <TextField 
                                    label="Description" 
                                    value={creature.description || ''} 
                                    onChange={(e) => onCreatureChange(index, 'description', e.target.value)} 
                                    fullWidth 
                                    margin="dense" 
                                    multiline 
                                    rows={2} 
                                />
                                <TextField 
                                    label="Count" 
                                    type="number" 
                                    value={creature.count || 1} 
                                    onChange={(e) => onCreatureChange(index, 'count', parseInt(e.target.value) || 1)} 
                                    InputProps={{ inputProps: { min: 1 } }} 
                                    margin="dense" 
                                />
                                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                                    <Button 
                                        onClick={() => onRemoveCreature(index)} 
                                        color="error" 
                                        variant="outlined"
                                    >
                                        Delete Creature
                                    </Button>
                                </Box>
                            </Paper>
                        </AccordionDetails>
                    </Accordion>
                </Box>
            ))}
            
            <Modal
                open={isModalOpen}
                onClose={onCloseModal}
                aria-labelledby="modal-title"
                aria-describedby="modal-description"
            >
                <Box sx={modalStyle}>
                    <Typography id="modal-title" variant="h6" component="h2">
                        Are you sure you want to delete the following {creaturesToDelete.length === 1 ? 'creature' : 'creatures'}?
                    </Typography>
                    <Typography id="modal-description" sx={{ mt: 2 }}>
                        {creaturesToDelete
                            .filter(index => index < creatures.length)
                            .map(index => creatures[index]?.name || "Unnamed creature")
                            .join(', ')}
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                        <Button onClick={onCloseModal} sx={{ mr: 2 }}>Cancel</Button>
                        <Button onClick={onConfirmRemoveCreatures} color="error">Delete</Button>
                    </Box>
                </Box>
            </Modal>
        </>
    );
};

export default CreaturesList;
