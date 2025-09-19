import React, { useState, useEffect } from 'react';
import { Box, TextField, Button, Paper, Accordion, AccordionSummary, AccordionDetails, Typography, Checkbox, Modal, Tooltip } from '@mui/material';
import { FaExpandAlt, FaArrowsAlt } from 'react-icons/fa';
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
    onReorderCreatures: (sourceIndex: number, destinationIndex: number) => void;
    draggedCreature: number | null;
    setDraggedCreature: React.Dispatch<React.SetStateAction<number | null>>;
    dragOverCreature: number | null;
    setDragOverCreature: React.Dispatch<React.SetStateAction<number | null>>;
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
    onConfirmRemoveCreatures,
    onReorderCreatures,
    draggedCreature,
    setDraggedCreature,
    dragOverCreature,
    setDragOverCreature
}) => {
    // State for tracking if drag is active (to lock page scrolling)
    const [isDragging, setIsDragging] = useState(false);
    
    // Touch drag state for mobile
    const [touchStartY, setTouchStartY] = useState<number | null>(null);
    const [touchCurrentY, setTouchCurrentY] = useState<number | null>(null);
    
    // Effect to lock/unlock page scrolling during drag
    useEffect(() => {
        if (isDragging) {
            document.body.style.overflow = 'hidden';
            document.body.style.touchAction = 'none';
        } else {
            document.body.style.overflow = '';
            document.body.style.touchAction = '';
        }
        
        // Cleanup on unmount
        return () => {
            document.body.style.overflow = '';
            document.body.style.touchAction = '';
        };
    }, [isDragging]);

    // Drag handlers for creatures
    const handleCreatureDragStart = (index: number, e: React.DragEvent<HTMLDivElement>) => {
        console.log('Creature drag start:', index);
        setDraggedCreature(index);
        setIsDragging(true);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', index.toString());
    };

    const handleCreatureDragOver = (index: number, e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setDragOverCreature(index);
    };

    const handleCreatureDrop = (index: number, e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        console.log('Creature drop:', draggedCreature, '->', index);
        if (draggedCreature !== null && draggedCreature !== index) {
            onReorderCreatures(draggedCreature, index);
        }
        setDraggedCreature(null);
        setDragOverCreature(null);
        setIsDragging(false);
    };

    const handleCreatureDragEnd = () => {
        console.log('Creature drag end');
        setDraggedCreature(null);
        setDragOverCreature(null);
        setIsDragging(false);
    };

    // Touch event handlers for mobile
    const handleTouchStart = (index: number, e: React.TouchEvent) => {
        console.log('Creature touch start:', index);
        setDraggedCreature(index);
        setIsDragging(true);
        setTouchStartY(e.touches[0].clientY);
        setTouchCurrentY(e.touches[0].clientY);
        e.stopPropagation();
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (draggedCreature === null) return;
        e.preventDefault(); // Prevent scrolling
        setTouchCurrentY(e.touches[0].clientY);
        
        // Find which creature we're hovering over
        const elementAtPoint = document.elementFromPoint(e.touches[0].clientX, e.touches[0].clientY);
        if (elementAtPoint) {
            const accordion = elementAtPoint.closest('[data-creature-index]');
            if (accordion) {
                const index = parseInt(accordion.getAttribute('data-creature-index') || '-1');
                if (index >= 0 && index !== draggedCreature) {
                    setDragOverCreature(index);
                }
            }
        }
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        console.log('Creature touch end');
        if (draggedCreature !== null && dragOverCreature !== null && draggedCreature !== dragOverCreature) {
            onReorderCreatures(draggedCreature, dragOverCreature);
        }
        setDraggedCreature(null);
        setDragOverCreature(null);
        setIsDragging(false);
        setTouchStartY(null);
        setTouchCurrentY(null);
        e.stopPropagation();
    };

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
                    <Accordion 
                        expanded={expanded === index} 
                        onChange={onAccordionChange(index)}
                        onDragOver={(e) => handleCreatureDragOver(index, e)}
                        onDrop={(e) => handleCreatureDrop(index, e)}
                        data-creature-index={index}
                        sx={{ 
                            flexGrow: 1,
                            ...(draggedCreature === index && { opacity: 0.5 }),
                            ...(dragOverCreature === index && draggedCreature !== index && { 
                                borderLeft: '4px solid #1976d2' 
                            })
                        }}
                    >
                        <AccordionSummary expandIcon={<FaExpandAlt />}>
                            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                                {/* Drag handle */}
                                <Tooltip title="Drag to reorder">
                                    <Box
                                        draggable
                                        onDragStart={(e) => handleCreatureDragStart(index, e)}
                                        onDragEnd={handleCreatureDragEnd}
                                        onTouchStart={(e) => handleTouchStart(index, e)}
                                        onTouchMove={handleTouchMove}
                                        onTouchEnd={handleTouchEnd}
                                        sx={{ 
                                            mr: 1,
                                            cursor: 'grab',
                                            '&:active': { cursor: 'grabbing' },
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            padding: '4px',
                                            borderRadius: '50%',
                                            '&:hover': {
                                                backgroundColor: 'action.hover'
                                            }
                                        }}
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <FaArrowsAlt size={16} />
                                    </Box>
                                </Tooltip>
                                <Typography sx={{ width: '33%', flexShrink: 0 }}>
                                    {creature.name || "Creature Name"}
                                </Typography>
                                <Typography sx={{ color: 'text.secondary' }}>
                                    {creature.count !== 1 && `Count: ${creature.count}`}
                                </Typography>
                            </Box>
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
