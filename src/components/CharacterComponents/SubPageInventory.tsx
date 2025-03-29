import React, { useState, useEffect, useRef, useContext } from 'react';
import { Character } from '../../types/Character';
import { Item } from '../../types/Item';
import { Box, TextField, Button, IconButton, Paper, Accordion, AccordionSummary, AccordionDetails, Typography, Checkbox, FormControlLabel, Modal } from '@mui/material';
import { FaTrash, FaExpandAlt } from 'react-icons/fa';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';

interface SubPageInventoryProps {
    character: Character;
    setCharacter: (character: Character) => void;
}

const SubPageInventory: React.FC<SubPageInventoryProps> = ({ character, setCharacter }) => {
    const [inventory, setInventory] = useState<Item[]>(character.inventory || []);
    const [expanded, setExpanded] = useState<number | false>(false);
    const [selectedItems, setSelectedItems] = useState<number[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [itemsToDelete, setItemsToDelete] = useState<number[]>([]);
    const [multiDeleteMode, setMultiDeleteMode] = useState(false);
    const debounceTimeout = useRef<NodeJS.Timeout | null>(null);
    const { saveCharacter } = useContext(ActiveCharacterContext);

    const handleChange = (index: number, field: keyof Item, value: string | number | boolean) => {
        const updatedInventory = [...inventory];
        updatedInventory[index] = { ...updatedInventory[index], [field]: value };
        setInventory(updatedInventory);
        
        // Prioritize name and description changes for immediate saves
        const isPriorityField = field === 'name' || field === 'description';
        debounceSaveInventory(updatedInventory, isPriorityField);
    };

    const addItem = () => {
        const newIndex = inventory.length;
        const updatedInventory = [...inventory, { name: '', count: 1, carrying: false }];
        setInventory(updatedInventory);
        setExpanded(newIndex);
        debounceSaveInventory(updatedInventory, true);
    };

    const removeItem = (indexes: number | number[]) => {
        const updatedInventory = inventory.filter((_, i) => !Array.isArray(indexes) ? i !== indexes : !indexes.includes(i));
        setInventory(updatedInventory);
        debounceSaveInventory(updatedInventory, true);
    };

    const confirmRemoveItems = () => {
        removeItem(itemsToDelete);
        setItemsToDelete([]);
        setIsModalOpen(false);
    };

    const handleRemoveItem = (index: number) => {
        setItemsToDelete([index]);
        setIsModalOpen(true);
    };

    const removeSelectedItems = () => {
        setItemsToDelete(selectedItems);
        setIsModalOpen(true);
    };

    const saveInventory = (updatedInventory: Item[]) => {
        // Update the character with the new inventory
        const updatedCharacter = { ...character, inventory: updatedInventory };
        setCharacter(updatedCharacter);
        
        // Trigger a save to persist changes
        if (saveCharacter) {
            console.log("Saving inventory changes...");
            saveCharacter();
        }
    };

    const debounceSaveInventory = (updatedInventory: Item[], isPriority: boolean = false) => {
        if (debounceTimeout.current) {
            clearTimeout(debounceTimeout.current);
        }
        
        // Use a shorter debounce time for name and description changes
        const debounceTime = isPriority ? 1000 : 2000;
        
        debounceTimeout.current = setTimeout(() => {
            saveInventory(updatedInventory);
        }, debounceTime) as unknown as NodeJS.Timeout;
    };

    useEffect(() => {
        setInventory(character.inventory || []);
    }, [character]);

    const handleAccordionChange = (index: number) => (event: React.SyntheticEvent, isExpanded: boolean) => {
        setExpanded(isExpanded ? index : false);
    };

    const handleSelectItem = (index: number) => {
        setSelectedItems(prevSelectedItems =>
            prevSelectedItems.includes(index)
                ? prevSelectedItems.filter(item => item !== index)
                : [...prevSelectedItems, index]
        );
    };

    const handleOpenModal = () => {
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setItemsToDelete([]);
    };

    const calculateTotalWeight = () => {
        return inventory.reduce((total, item) => {
            if (item.carrying) return total;
            const itemWeight = item.weight || 0;
            const itemCount = item.count || 1;
            return total + (itemWeight * itemCount);
        }, 0);
    };

    const toggleMultiDeleteMode = () => {
        if (multiDeleteMode && selectedItems.length === 0) {
            setMultiDeleteMode(false);
        } else {
            setMultiDeleteMode(true);
        }
    };

    const boxSx = {
        width: '50%',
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
        <Box sx={boxSx}>
            <Typography variant="h6">Total Weight: {calculateTotalWeight()} Kg</Typography>
            <Button onClick={addItem}>Add Item</Button>
            <Button onClick={toggleMultiDeleteMode}>
                {multiDeleteMode ? (selectedItems.length === 0 ? "Cancel Multi Delete" : "Delete Selected Items") : "Multi Delete"}
            </Button>
            {inventory.map((item, index) => (
                <Box key={index} sx={{ display: 'flex', alignItems: 'center' }}>
                    {multiDeleteMode && (
                        <Checkbox
                            checked={selectedItems.includes(index)}
                            onChange={() => handleSelectItem(index)}
                        />
                    )}
                    <Accordion expanded={expanded === index} onChange={handleAccordionChange(index)} sx={{ flexGrow: 1 }}>
                        <AccordionSummary expandIcon={<FaExpandAlt />}>
                            <Typography sx={{ width: '33%', flexShrink: 0 }}>
                                {item.name || "Item Name"}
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
                                    onChange={(e) => handleChange(index, 'name', e.target.value)}
                                    sx={{ mb: 2 }}
                                />
                                <Box sx={{ display: 'flex', mb: 2 }}>
                                    <TextField
                                        label="Count"
                                        type="number"
                                        value={item.count || 1}
                                        onChange={(e) => handleChange(index, 'count', parseInt(e.target.value))}
                                        sx={{ mr: 2 }}
                                    />
                                    <TextField
                                        label="Weight (Kg)"
                                        type="number"
                                        value={item.weight || ''}
                                        onChange={(e) => handleChange(index, 'weight', parseFloat(e.target.value))}
                                        sx={{ mr: 2 }}
                                    />
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                checked={item.carrying !== undefined ? item.carrying : false}
                                                onChange={(e) => handleChange(index, 'carrying', e.target.checked)}
                                            />
                                        }
                                        label="Stored away"
                                    />
                                </Box>
                                <TextField
                                    label="Description"
                                    value={item.description || ''}
                                    onChange={(e) => handleChange(index, 'description', e.target.value)}
                                    multiline
                                    rows={4}
                                    sx={{ mb: 2 }}
                                />
                                <IconButton onClick={() => handleRemoveItem(index)}>
                                    <FaTrash />
                                </IconButton>
                            </Paper>
                        </AccordionDetails>
                    </Accordion>
                </Box>
            ))}
            <Modal
                open={isModalOpen}
                onClose={handleCloseModal}
                aria-labelledby="modal-title"
                aria-describedby="modal-description"
            >
                <Box sx={modalStyle}>
                    <Typography id="modal-title" variant="h6" component="h2">
                        Are you sure you want to delete the following {itemsToDelete.length === 1 ? 'item' : 'items'}?
                    </Typography>
                    <Typography id="modal-description" sx={{ mt: 2 }}>
                        {itemsToDelete.map(index => inventory[index].name).join(', ')}
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                        <Button onClick={handleCloseModal} sx={{ mr: 2 }}>Cancel</Button>
                        <Button onClick={confirmRemoveItems} color="error">Delete</Button>
                    </Box>
                </Box>
            </Modal>
        </Box>
    );
};

export default SubPageInventory;
