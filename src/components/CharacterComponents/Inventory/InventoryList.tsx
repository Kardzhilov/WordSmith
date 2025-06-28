import React, { useState } from 'react';
import { Box, TextField, Button, Paper, Accordion, AccordionSummary, AccordionDetails, Typography, Checkbox, FormControlLabel, Modal } from '@mui/material';
import { FaExpandAlt } from 'react-icons/fa';
import { GiKnapsack, GiHorseHead } from 'react-icons/gi';
import { Item } from '../../../types/Item';

interface InventoryListProps {
    inventory: Item[];
    expanded: number | false;
    selectedItems: number[];
    multiDeleteMode: boolean;
    isModalOpen: boolean;
    itemsToDelete: number[];
    onAddItem: () => void;
    onToggleMultiDeleteMode: () => void;
    onAccordionChange: (index: number) => (event: React.SyntheticEvent, isExpanded: boolean) => void;
    onSelectItem: (index: number) => void;
    onItemChange: (index: number, field: keyof Item, value: string | number | boolean) => void;
    onRemoveItem: (index: number) => void;
    onCloseModal: () => void;
    onConfirmRemoveItems: () => void;
    calculateTotalWeight: () => number;
}

const InventoryList: React.FC<InventoryListProps> = ({
    inventory,
    expanded,
    selectedItems,
    multiDeleteMode,
    isModalOpen,
    itemsToDelete,
    onAddItem,
    onToggleMultiDeleteMode,
    onAccordionChange,
    onSelectItem,
    onItemChange,
    onRemoveItem,
    onCloseModal,
    onConfirmRemoveItems,
    calculateTotalWeight
}) => {
    const [activeTab, setActiveTab] = useState<'gear' | 'creatures'>('gear');
    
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
            {/* Tab Navigation */}
            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2, borderBottom: 1, borderColor: 'divider' }}>
                <Button
                    onClick={() => setActiveTab('gear')}
                    variant={activeTab === 'gear' ? 'contained' : 'text'}
                    startIcon={<GiKnapsack />}
                    sx={{ mr: 1, borderRadius: 0, borderBottom: activeTab === 'gear' ? 2 : 0, borderColor: 'primary.main' }}
                >
                    Gear
                </Button>
                <Button
                    onClick={() => setActiveTab('creatures')}
                    variant={activeTab === 'creatures' ? 'contained' : 'text'}
                    startIcon={<GiHorseHead />}
                    sx={{ borderRadius: 0, borderBottom: activeTab === 'creatures' ? 2 : 0, borderColor: 'primary.main' }}
                >
                    Creatures
                </Button>
            </Box>

            {/* Total Weight - only shown for Gear tab */}
            {activeTab === 'gear' && (
                <Typography variant="h6" sx={{ mb: 2 }}>
                    Total Weight: {calculateTotalWeight()} Kg
                </Typography>
            )}

            <Button onClick={onAddItem}>Add {activeTab === 'gear' ? 'Item' : 'Creature'}</Button>
            <Button onClick={onToggleMultiDeleteMode} color={multiDeleteMode ? "secondary" : "primary"}>
                {multiDeleteMode ? (selectedItems.length === 0 ? "Cancel" : "Delete Selected") : "Multi Delete"}
            </Button>
            
            {/* Inventory Items */}
            {inventory.map((item, index) => (
                <Box key={index} sx={{ display: 'flex', alignItems: 'center' }}>
                    {multiDeleteMode && (
                        <Checkbox
                            checked={selectedItems.includes(index)}
                            onChange={() => onSelectItem(index)}
                        />
                    )}
                    <Accordion expanded={expanded === index} onChange={onAccordionChange(index)} sx={{ flexGrow: 1 }}>
                        <AccordionSummary expandIcon={<FaExpandAlt />}>
                            <Typography sx={{ width: '33%', flexShrink: 0 }}>
                                {item.name || `${activeTab === 'gear' ? 'Item' : 'Creature'} Name`}
                            </Typography>
                            <Typography sx={{ color: 'text.secondary' }}>
                                {item.count !== 1 && `Count: ${item.count}`} {item.carrying ? " (Stored away)" : ""}
                            </Typography>
                        </AccordionSummary>
                        <AccordionDetails>
                            <Paper sx={{ display: 'flex', flexDirection: 'column', mb: 2, p: 2 }}>
                                <TextField 
                                    label="Name" 
                                    value={item.name} 
                                    onChange={(e) => onItemChange(index, 'name', e.target.value)} 
                                    fullWidth 
                                    margin="dense" 
                                />
                                <TextField 
                                    label="Description" 
                                    value={item.description || ''} 
                                    onChange={(e) => onItemChange(index, 'description', e.target.value)} 
                                    fullWidth 
                                    margin="dense" 
                                    multiline 
                                    rows={2} 
                                />
                                <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                                    <TextField 
                                        label="Count" 
                                        type="number" 
                                        value={item.count} 
                                        onChange={(e) => onItemChange(index, 'count', parseInt(e.target.value) || 1)} 
                                        InputProps={{ inputProps: { min: 1 } }} 
                                        margin="dense" 
                                        sx={{ flex: 1 }}
                                    />
                                    {/* Weight field - only show for Gear tab */}
                                    {activeTab === 'gear' && (
                                        <TextField 
                                            label="Weight (Kg)" 
                                            type="number"
                                            value={item.weight === undefined || item.weight === null ? '' : String(item.weight)} 
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                if (val === "") {
                                                    onItemChange(index, 'weight', 0);
                                                } else {
                                                    const parsedValue = parseFloat(val);
                                                    if (!isNaN(parsedValue)) {
                                                        onItemChange(index, 'weight', parsedValue);
                                                    } else if (val === "-") {
                                                        // Allow typing negative for a moment, though weight shouldn't be negative
                                                    }
                                                }
                                            }} 
                                            InputProps={{ inputProps: { step: "any" } }}
                                            margin="dense" 
                                            sx={{ flex: 1 }}
                                        />
                                    )}
                                </Box>
                                {/* Carrying checkbox - only show for Gear tab */}
                                {activeTab === 'gear' && (
                                    <FormControlLabel
                                        control={<Checkbox checked={item.carrying || false} onChange={(e) => onItemChange(index, 'carrying', e.target.checked)} />}
                                        label="Stored away (does not count towards weight)"
                                    />
                                )}
                                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                                    <Button 
                                        onClick={() => onRemoveItem(index)} 
                                        color="error" 
                                        variant="outlined"
                                    >
                                        Delete {activeTab === 'gear' ? 'Item' : 'Creature'}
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
                        Are you sure you want to delete the following {itemsToDelete.length === 1 ? 'item' : 'items'}?
                    </Typography>
                    <Typography id="modal-description" sx={{ mt: 2 }}>
                        {itemsToDelete
                            .filter(index => index < inventory.length)
                            .map(index => inventory[index]?.name || "Unnamed item")
                            .join(', ')}
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                        <Button onClick={onCloseModal} sx={{ mr: 2 }}>Cancel</Button>
                        <Button onClick={onConfirmRemoveItems} color="error">Delete</Button>
                    </Box>
                </Box>
            </Modal>
        </>
    );
};

export default InventoryList;
