import React, { useState } from 'react';
import { Box, TextField, Button, Paper, Accordion, AccordionSummary, AccordionDetails, Typography, Checkbox, Modal, Divider } from '@mui/material';
import { FaExpandAlt, FaPlus } from 'react-icons/fa';
import { Creature } from '../../../types/Creature';
import { Item } from '../../../types/Item';
import { Character } from '../../../types/Character';

interface CreaturesListProps {
    creatures: Creature[];
    expanded: number | false;
    selectedCreatures: number[];
    multiDeleteMode: boolean;
    isModalOpen: boolean;
    creaturesToDelete: number[];
    character: Character; // Add character to calculate item age
    onAddCreature: () => void;
    onToggleMultiDeleteMode: () => void;
    onAccordionChange: (index: number) => (event: React.SyntheticEvent, isExpanded: boolean) => void;
    onSelectCreature: (index: number) => void;
    onCreatureChange: (index: number, field: keyof Creature, value: string | number | boolean | Item[]) => void;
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
    character,
    onAddCreature,
    onToggleMultiDeleteMode,
    onAccordionChange,
    onSelectCreature,
    onCreatureChange,
    onRemoveCreature,
    onCloseModal,
    onConfirmRemoveCreatures
}) => {
    const [expandedCreatureInventory, setExpandedCreatureInventory] = useState<number | false>(false);

    // Helper function to calculate item age
    const getItemAge = (item: Item) => {
        if (!item.ageWhenObtained || !character.age) return 0;
        return character.age - item.ageWhenObtained;
    };
    
    // Helper function to calculate days until expiry
    const getDaysUntilExpiry = (item: Item) => {
        if (!item.expiryDays || !item.ageWhenObtained || !character.age) return null;
        const itemAge = getItemAge(item);
        return Math.max(0, item.expiryDays - itemAge);
    };

    // Helper function to add item to creature inventory
    const addItemToCreature = (creatureIndex: number) => {
        const newItem: Item = {
            name: 'New Item',
            description: '',
            count: 1,
            weight: undefined, // Don't set weight by default
            carrying: false,
            worn: false,
            ageWhenObtained: character.age || 0, // Use current character age
            charges: undefined, // Don't set charges by default
            maxCharges: undefined,
            expiryDays: undefined, // Don't set expiry by default
            isWeapon: false,
            isArmor: false,
            isShield: false
        };
        
        const creature = creatures[creatureIndex];
        const currentInventory = creature.inventory || [];
        const updatedInventory = [...currentInventory, newItem];
        
        onCreatureChange(creatureIndex, 'inventory', updatedInventory);
    };

    // Helper function to use item charges
    const useItemCharge = (creatureIndex: number, itemIndex: number) => {
        const creature = creatures[creatureIndex];
        const item = creature.inventory?.[itemIndex];
        if (item && item.charges && item.charges > 0) {
            updateCreatureItem(creatureIndex, itemIndex, 'charges', item.charges - 1);
        }
    };
    const updateCreatureItem = (creatureIndex: number, itemIndex: number, field: keyof Item, value: any) => {
        const creature = creatures[creatureIndex];
        const currentInventory = creature.inventory || [];
        const updatedInventory = [...currentInventory];
        updatedInventory[itemIndex] = { ...updatedInventory[itemIndex], [field]: value };
        
        onCreatureChange(creatureIndex, 'inventory', updatedInventory);
    };

    // Helper function to remove item from creature inventory
    const removeCreatureItem = (creatureIndex: number, itemIndex: number) => {
        const creature = creatures[creatureIndex];
        const currentInventory = creature.inventory || [];
        const updatedInventory = currentInventory.filter((_, index) => index !== itemIndex);
        
        onCreatureChange(creatureIndex, 'inventory', updatedInventory);
    };

    // Helper function to calculate total weight carried by creature
    const calculateCreatureWeight = (creature: Creature): number => {
        if (!creature.inventory) return 0;
        return creature.inventory.reduce((total, item) => {
            if (item.carrying) return total; // Skip items marked as "stored away"
            return total + (item.weight || 0) * (item.count || 1);
        }, 0);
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
                    <Accordion expanded={expanded === index} onChange={onAccordionChange(index)} sx={{ flexGrow: 1 }}>
                        <AccordionSummary expandIcon={<FaExpandAlt />}>
                            <Box sx={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                                    <Typography sx={{ width: '33%', flexShrink: 0 }}>
                                        {creature.name || "Creature Name"}
                                    </Typography>
                                    <Typography sx={{ color: 'text.secondary', flex: 1 }}>
                                        {creature.count !== 1 && `Count: ${creature.count}`}
                                        {creature.inventory && creature.inventory.length > 0 && 
                                            ` • Carrying ${creature.inventory.length} items (${calculateCreatureWeight(creature)} kg)`
                                        }
                                    </Typography>
                                </Box>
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

                                {/* Creature Inventory Section */}
                                <Divider sx={{ my: 2 }} />
                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                                    <Typography variant="h6">Creature Inventory</Typography>
                                    <Button 
                                        onClick={() => addItemToCreature(index)}
                                        startIcon={<FaPlus />}
                                        variant="outlined"
                                        size="small"
                                    >
                                        Add Item
                                    </Button>
                                </Box>
                                
                                {creature.inventory && creature.inventory.length > 0 && (
                                    <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                                        Total Weight: {calculateCreatureWeight(creature)} kg
                                    </Typography>
                                )}

                                {/* Items in creature inventory */}
                                {creature.inventory?.map((item, itemIndex) => (
                                    <Accordion 
                                        key={itemIndex}
                                        expanded={expandedCreatureInventory === itemIndex} 
                                        onChange={(_, isExpanded) => setExpandedCreatureInventory(isExpanded ? itemIndex : false)}
                                        sx={{ mb: 1 }}
                                    >
                                        <AccordionSummary expandIcon={<FaExpandAlt />}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                                                <Typography sx={{ width: '50%', flexShrink: 0 }}>
                                                    {item.name || "Item Name"}
                                                </Typography>
                                                <Typography sx={{ color: 'text.secondary', flex: 1 }}>
                                                    {(item.count && item.count !== 1) && `Count: ${item.count}`} 
                                                    {item.carrying ? " (Stored)" : ""}
                                                    {(item.charges && item.charges > 0) && ` • ${item.charges}/${item.maxCharges || item.charges} charges`}
                                                    {(item.weight && item.weight > 0) && ` • ${(item.weight * (item.count || 1))} kg`}
                                                    {(item.expiryDays && item.expiryDays > 0 && getDaysUntilExpiry(item) !== null) && (
                                                        getDaysUntilExpiry(item) === 0 ? ' • EXPIRED' : 
                                                        getDaysUntilExpiry(item)! <= 7 ? ` • Expires in ${getDaysUntilExpiry(item)} days` : 
                                                        ` • Expires in ${getDaysUntilExpiry(item)} days`
                                                    )}
                                                </Typography>
                                                {/* Use button for items with charges */}
                                                {item.charges && item.charges > 0 && (
                                                    <Button 
                                                        size="small" 
                                                        variant="outlined" 
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            useItemCharge(index, itemIndex);
                                                        }}
                                                        sx={{ ml: 1 }}
                                                    >
                                                        Use
                                                    </Button>
                                                )}
                                            </Box>
                                        </AccordionSummary>
                                        <AccordionDetails>
                                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                                                <TextField 
                                                    label="Item Name" 
                                                    value={item.name} 
                                                    onChange={(e) => updateCreatureItem(index, itemIndex, 'name', e.target.value)} 
                                                    fullWidth 
                                                    size="small"
                                                />
                                                <TextField 
                                                    label="Description" 
                                                    value={item.description || ''} 
                                                    onChange={(e) => updateCreatureItem(index, itemIndex, 'description', e.target.value)} 
                                                    fullWidth 
                                                    multiline 
                                                    rows={2}
                                                    size="small"
                                                />
                                                <Box sx={{ display: 'flex', gap: 1 }}>
                                                    <TextField 
                                                        label="Count" 
                                                        type="number" 
                                                        value={item.count || 1} 
                                                        onChange={(e) => updateCreatureItem(index, itemIndex, 'count', parseInt(e.target.value) || 1)} 
                                                        InputProps={{ inputProps: { min: 1 } }} 
                                                        size="small"
                                                        sx={{ flex: 1 }}
                                                    />
                                                    <TextField 
                                                        label="Weight (kg)" 
                                                        type="number" 
                                                        value={item.weight ?? ''} 
                                                        onChange={(e) => updateCreatureItem(index, itemIndex, 'weight', e.target.value ? parseFloat(e.target.value) : undefined)} 
                                                        InputProps={{ inputProps: { step: "any", min: 0 } }} 
                                                        size="small"
                                                        sx={{ flex: 1 }}
                                                    />
                                                </Box>

                                                {/* Charges section */}
                                                <Box sx={{ display: 'flex', gap: 1 }}>
                                                    <TextField 
                                                        label="Current Charges" 
                                                        type="number" 
                                                        value={item.charges ?? ''} 
                                                        onChange={(e) => updateCreatureItem(index, itemIndex, 'charges', e.target.value ? parseInt(e.target.value) : undefined)} 
                                                        InputProps={{ inputProps: { min: 0 } }} 
                                                        size="small"
                                                        sx={{ flex: 1 }}
                                                    />
                                                    <TextField 
                                                        label="Max Charges" 
                                                        type="number" 
                                                        value={item.maxCharges ?? ''} 
                                                        onChange={(e) => updateCreatureItem(index, itemIndex, 'maxCharges', e.target.value ? parseInt(e.target.value) : undefined)} 
                                                        InputProps={{ inputProps: { min: 0 } }} 
                                                        size="small"
                                                        sx={{ flex: 1 }}
                                                    />
                                                </Box>

                                                {/* Expiry section */}
                                                <TextField 
                                                    label="Expiry (days from creation)" 
                                                    type="number" 
                                                    value={item.expiryDays ?? ''} 
                                                    onChange={(e) => updateCreatureItem(index, itemIndex, 'expiryDays', e.target.value ? parseInt(e.target.value) : undefined)} 
                                                    InputProps={{ inputProps: { min: 0 } }} 
                                                    size="small"
                                                    helperText={item.expiryDays ? "Set empty to disable expiry" : ""}
                                                />

                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                    <Checkbox 
                                                        checked={item.carrying || false} 
                                                        onChange={(e) => updateCreatureItem(index, itemIndex, 'carrying', e.target.checked)}
                                                    />
                                                    <Typography variant="caption" component="label">
                                                        Stored away (doesn't count towards weight)
                                                    </Typography>
                                                </Box>
                                                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
                                                    <Button 
                                                        onClick={() => removeCreatureItem(index, itemIndex)} 
                                                        color="error" 
                                                        variant="text"
                                                        size="small"
                                                    >
                                                        Remove Item
                                                    </Button>
                                                </Box>
                                            </Box>
                                        </AccordionDetails>
                                    </Accordion>
                                ))}

                                {creature.inventory?.length === 0 && (
                                    <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic', textAlign: 'center', py: 2 }}>
                                        This creature is not carrying any items
                                    </Typography>
                                )}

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
