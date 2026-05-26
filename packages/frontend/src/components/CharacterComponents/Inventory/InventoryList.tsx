import React, { useState, useEffect } from 'react';
import { Box, TextField, Button, Paper, Accordion, AccordionSummary, AccordionDetails, Typography, Checkbox, FormControlLabel, Modal, Tooltip, ToggleButtonGroup, ToggleButton, Select, MenuItem, FormControl, InputLabel } from '@mui/material';
import { FaExpandAlt, FaArrowsAlt } from 'react-icons/fa';
import { GiKnapsack, GiHorseHead, GiChestArmor, GiSwordBrandish, GiShield, GiCrystalBall, GiPowder } from 'react-icons/gi';
import { Item } from '../../../types/Item';
import { Creature } from '../../../types/Creature';
import { Character } from '../../../types/Character';
import CreaturesList from './CreaturesList';
import WeaponStatsEditor from './WeaponStatsEditor';
import ArmorStatsEditor from './ArmorStatsEditor';
import ShieldStatsEditor from './ShieldStatsEditor';
import channelingStones from '../../../data/channelingStones.json';
import logger from '../../../utils/logger';

interface InventoryListProps {
    character: Character;
    inventory: Item[];
    creatures: Creature[];
    expanded: number | false;
    selectedItems: number[];
    multiDeleteMode: boolean;
    isModalOpen: boolean;
    itemsToDelete: number[];
    onAddItem: () => void;
    onAddCreature: () => void;
    onToggleMultiDeleteMode: () => void;
    onAccordionChange: (index: number) => (event: React.SyntheticEvent, isExpanded: boolean) => void;
    onSelectItem: (index: number) => void;
    onItemChange: (index: number, field: keyof Item, value: Item[keyof Item]) => void;
    onCreatureChange: (index: number, field: keyof Creature, value: string | number | boolean) => void;
    onRemoveItem: (index: number) => void;
    onRemoveCreature: (index: number) => void;
    onCloseModal: () => void;
    onConfirmRemoveItems: () => void;
    onReorderItems: (sourceIndex: number, destinationIndex: number) => void;
    onReorderCreatures: (sourceIndex: number, destinationIndex: number) => void;
    calculateTotalWeight: () => number;
}

const InventoryList: React.FC<InventoryListProps> = ({
    character,
    inventory,
    creatures,
    expanded,
    selectedItems,
    multiDeleteMode,
    isModalOpen,
    itemsToDelete,
    onAddItem,
    onAddCreature,
    onToggleMultiDeleteMode,
    onAccordionChange,
    onSelectItem,
    onItemChange,
    onCreatureChange,
    onRemoveItem,
    onRemoveCreature,
    onCloseModal,
    onConfirmRemoveItems,
    onReorderItems,
    onReorderCreatures,
    calculateTotalWeight
}) => {
    const [activeTab, setActiveTab] = useState<'gear' | 'creatures'>('gear');
    const [equipFilter, setEquipFilter] = useState<'all' | 'equipped' | 'unequipped'>('all');
    
    // Drag and drop state for items
    const [draggedItem, setDraggedItem] = useState<number | null>(null);
    const [dragOverItem, setDragOverItem] = useState<number | null>(null);
    
    // Drag and drop state for creatures
    const [draggedCreature, setDraggedCreature] = useState<number | null>(null);
    const [dragOverCreature, setDragOverCreature] = useState<number | null>(null);
    
    // State for tracking if drag is active (to lock page scrolling)
    const [isDragging, setIsDragging] = useState(false);
    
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

    // Drag handlers for items
    const handleItemDragStart = (index: number, e: React.DragEvent<HTMLDivElement>) => {
        logger.debug('Drag start:', index);
        setDraggedItem(index);
        setIsDragging(true);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', index.toString());
    };

    const handleItemDragOver = (index: number, e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setDragOverItem(index);
    };

    const handleItemDrop = (index: number, e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        logger.debug('Drop:', draggedItem, '->', index);
        if (draggedItem !== null && draggedItem !== index) {
            onReorderItems(draggedItem, index);
        }
        setDraggedItem(null);
        setDragOverItem(null);
        setIsDragging(false);
    };

    const handleItemDragEnd = () => {
        logger.debug('Drag end');
        setDraggedItem(null);
        setDragOverItem(null);
        setIsDragging(false);
    };

    // Touch event handlers for mobile
    const handleTouchStart = (index: number, e: React.TouchEvent) => {
        logger.debug('Touch start:', index);
        setDraggedItem(index);
        setIsDragging(true);
        e.stopPropagation();
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (draggedItem === null) return;
        e.preventDefault(); // Prevent scrolling
        
        // Find which item we're hovering over
        const elementAtPoint = document.elementFromPoint(e.touches[0].clientX, e.touches[0].clientY);
        if (elementAtPoint) {
            const accordion = elementAtPoint.closest('[data-accordion-index]');
            if (accordion) {
                const index = parseInt(accordion.getAttribute('data-accordion-index') || '-1');
                if (index >= 0 && index !== draggedItem) {
                    setDragOverItem(index);
                }
            }
        }
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        logger.debug('Touch end');
        if (draggedItem !== null && dragOverItem !== null && draggedItem !== dragOverItem) {
            onReorderItems(draggedItem, dragOverItem);
        }
        setDraggedItem(null);
        setDragOverItem(null);
        setIsDragging(false);
        e.stopPropagation();
    };
    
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
    
    // Helper function to use item charges
    const consumeItemCharge = (index: number) => {
        const item = inventory[index];
        if (item.charges && item.charges > 0) {
            onItemChange(index, 'charges', item.charges - 1);
        }
    };
    
    const modalStyle = {
        position: 'absolute' as const,
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 400,
        bgcolor: 'background.paper',
        border: '2px solid var(--ws-border-strong)',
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

            {/* Content based on active tab */}
            {activeTab === 'gear' ? (
                <>
                    {/* Total Weight - only shown for Gear tab */}
                    <Typography variant="h6" sx={{ mb: 2 }}>
                        Total Weight: {calculateTotalWeight()} Kg
                    </Typography>

                    {/* Filter + actions row */}
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center', mb: 2 }}>
                        <Button onClick={onAddItem}>Add Item</Button>
                        <Button onClick={onToggleMultiDeleteMode} color={multiDeleteMode ? "secondary" : "primary"}>
                            {multiDeleteMode ? (selectedItems.length === 0 ? "Cancel" : "Delete Selected") : "Multi Delete"}
                        </Button>
                        <ToggleButtonGroup
                            value={equipFilter}
                            exclusive
                            onChange={(_, val) => { if (val !== null) setEquipFilter(val); }}
                            size="small"
                            sx={{ ml: 'auto' }}
                        >
                            <ToggleButton value="all">All</ToggleButton>
                            <ToggleButton value="equipped">Equipped</ToggleButton>
                            <ToggleButton value="unequipped">Unequipped</ToggleButton>
                        </ToggleButtonGroup>
                    </Box>
                    
                    {/* Inventory Items */}
                    {inventory.map((item, index) => {
                        // Apply equip filter
                        if (equipFilter === 'equipped' && !item.worn) return null;
                        if (equipFilter === 'unequipped' && item.worn) return null;
                        return (
                        <Box key={index} sx={{ display: 'flex', alignItems: 'center' }}>
                            {multiDeleteMode && (
                                <Checkbox
                                    checked={selectedItems.includes(index)}
                                    onChange={() => onSelectItem(index)}
                                />
                            )}
                                                        <Accordion 
                                key={index} 
                                expanded={expanded === index}
                                onChange={onAccordionChange(index)}
                                onDragOver={(e) => handleItemDragOver(index, e)}
                                onDrop={(e) => handleItemDrop(index, e)}
                                data-accordion-index={index}
                                sx={{ 
                                    marginBottom: 1,
                                    ...(item.expiryDays && getDaysUntilExpiry(item) === 0 && {
                                        backgroundColor: 'error.light',
                                        '& .MuiAccordionSummary-root': {
                                            backgroundColor: 'error.light'
                                        }
                                    }),
                                    ...(item.expiryDays && getDaysUntilExpiry(item) !== null && getDaysUntilExpiry(item)! > 0 && getDaysUntilExpiry(item)! <= 3 && {
                                        backgroundColor: 'warning.light',
                                        '& .MuiAccordionSummary-root': {
                                            backgroundColor: 'warning.light'
                                        }
                                    }),
                                    ...(dragOverItem === index && {
                                        backgroundColor: 'primary.light',
                                        '& .MuiAccordionSummary-root': {
                                            backgroundColor: 'primary.light'
                                        }
                                    }),
                                    ...(draggedItem === index && {
                                        opacity: 0.5
                                    })
                                }}
                            >
                                <AccordionSummary expandIcon={<FaExpandAlt />}>
                                    <Box sx={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                                        <Box sx={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                                                {/* Drag handle */}
                                                <Tooltip title="Drag to reorder">
                                                    <Box
                                                        draggable
                                                        onDragStart={(e) => handleItemDragStart(index, e)}
                                                        onDragEnd={handleItemDragEnd}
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
                                                    {item.name || "Item Name"}
                                                </Typography>
                                                <Typography sx={{ color: 'text.secondary', flex: 1 }}>
                                                    {item.count !== 1 && `Count: ${item.count}`} 
                                                    {item.carrying ? " (Stored away)" : ""}
                                                    {item.worn ? " (Worn)" : ""}
                                                    {item.charges && ` (${item.charges}/${item.maxCharges || item.charges} charges)`}
                                                </Typography>
                                                {/* Use button for items with charges */}
                                                {item.charges && item.charges > 0 && (
                                                    <Button 
                                                        size="small" 
                                                        variant="outlined" 
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            consumeItemCharge(index);
                                                        }}
                                                        sx={{ ml: 1 }}
                                                    >
                                                        Use
                                                    </Button>
                                                )}
                                            </Box>
                                            {/* Show expiry info if applicable */}
                                            <Box sx={{ display: 'flex', gap: 2, mt: 0.5 }}>
                                                {item.expiryDays && (
                                                    <Typography 
                                                        variant="caption" 
                                                        sx={{ 
                                                            color: getDaysUntilExpiry(item) === 0 ? 'error.main' : 
                                                                   getDaysUntilExpiry(item) !== null && getDaysUntilExpiry(item)! <= 3 ? 'warning.main' : 
                                                                   'text.secondary'
                                                        }}
                                                    >
                                                        {getDaysUntilExpiry(item) === 0 ? 'EXPIRED' : 
                                                         getDaysUntilExpiry(item) !== null ? `Expires in ${getDaysUntilExpiry(item)} days` : ''}
                                                    </Typography>
                                                )}
                                            </Box>
                                        </Box>
                                    </Box>
                                </AccordionSummary>
                                <AccordionDetails>
                                    {/* Item details form - this will be extensive */}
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
                                        
                                        {/* Basic item properties */}
                                        <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                                            <TextField 
                                                label="Count" 
                                                type="number" 
                                                value={item.count} 
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    onItemChange(index, 'count', val === '' ? '' : (parseInt(val) || 1));
                                                }}
                                                onBlur={(e) => {
                                                    if (e.target.value === '' || parseInt(e.target.value) < 1) {
                                                        onItemChange(index, 'count', 1);
                                                    }
                                                }}
                                                slotProps={{ htmlInput: { min: 1 } }} 
                                                margin="dense" 
                                                sx={{ flex: 1 }}
                                            />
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
                                                        }
                                                    }
                                                }} 
                                                slotProps={{ htmlInput: { step: "any" } }}
                                                margin="dense" 
                                                sx={{ flex: 1 }}
                                            />
                                        </Box>
                                        
                                        {/* Age display */}
                                        <Typography variant="body2" sx={{ mt: 1, mb: 1 }}>
                                            Item Age: {getItemAge(item)} days
                                        </Typography>
                                        
                                        {/* Charges section */}
                                        <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                                            <TextField 
                                                label="Current Charges" 
                                                type="number" 
                                                value={item.charges || ''} 
                                                onChange={(e) => onItemChange(index, 'charges', parseInt(e.target.value) || 0)} 
                                                slotProps={{ htmlInput: { min: 0 } }} 
                                                margin="dense" 
                                                sx={{ flex: 1 }}
                                            />
                                            <TextField 
                                                label="Max Charges" 
                                                type="number" 
                                                value={item.maxCharges || ''} 
                                                onChange={(e) => onItemChange(index, 'maxCharges', parseInt(e.target.value) || 0)} 
                                                slotProps={{ htmlInput: { min: 0 } }} 
                                                margin="dense" 
                                                sx={{ flex: 1 }}
                                            />
                                        </Box>
                                        
                                        {/* Expiry section */}
                                        <TextField 
                                            label="Expiry (days from creation)" 
                                            type="number" 
                                            value={item.expiryDays || ''} 
                                            onChange={(e) => onItemChange(index, 'expiryDays', parseInt(e.target.value) || 0)} 
                                            slotProps={{ htmlInput: { min: 0 } }} 
                                            margin="dense" 
                                            helperText={item.expiryDays ? `Expires in ${getDaysUntilExpiry(item)} days` : ''}
                                        />
                                        
                                        {/* Status checkboxes */}
                                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 1 }}>
                                            <FormControlLabel
                                                control={<Checkbox checked={item.carrying || false} onChange={(e) => onItemChange(index, 'carrying', e.target.checked)} />}
                                                label="Stored away (does not count towards weight)"
                                            />
                                            <FormControlLabel
                                                control={<Checkbox checked={item.worn || false} onChange={(e) => onItemChange(index, 'worn', e.target.checked)} />}
                                                label="Currently worn/equipped"
                                            />
                                            
                                            {/* Equipment type checkboxes with icons in a horizontal line */}
                                            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', justifyContent: 'center', mt: 1 }}>
                                                <Tooltip title="This item is a weapon">
                                                    <FormControlLabel
                                                        control={
                                                            <Checkbox 
                                                                checked={item.isWeapon || false} 
                                                                onChange={(e) => onItemChange(index, 'isWeapon', e.target.checked)}
                                                                icon={<GiSwordBrandish style={{ fontSize: '3rem' }} />}
                                                                checkedIcon={<GiSwordBrandish style={{ color: 'var(--ws-primary-dark)', fontSize: '3rem' }} />}
                                                            />
                                                        }
                                                        label=""
                                                    />
                                                </Tooltip>
                                                <Tooltip title="This item is armor">
                                                    <FormControlLabel
                                                        control={
                                                            <Checkbox 
                                                                checked={item.isArmor || false} 
                                                                onChange={(e) => onItemChange(index, 'isArmor', e.target.checked)}
                                                                icon={<GiChestArmor style={{ fontSize: '3rem' }} />}
                                                                checkedIcon={<GiChestArmor style={{ color: 'var(--ws-primary-dark)', fontSize: '3rem' }} />}
                                                            />
                                                        }
                                                        label=""
                                                    />
                                                </Tooltip>
                                                <Tooltip title="This item is a shield">
                                                    <FormControlLabel
                                                        control={
                                                            <Checkbox 
                                                                checked={item.isShield || false} 
                                                                onChange={(e) => onItemChange(index, 'isShield', e.target.checked)}
                                                                icon={<GiShield style={{ fontSize: '3rem' }} />}
                                                                checkedIcon={<GiShield style={{ color: 'var(--ws-primary-dark)', fontSize: '3rem' }} />}
                                                            />
                                                        }
                                                        label=""
                                                    />
                                                </Tooltip>
                                                <Tooltip title="This item is a channeling stone">
                                                    <FormControlLabel
                                                        control={
                                                            <Checkbox 
                                                                checked={item.isChannelingStone || false} 
                                                                onChange={(e) => onItemChange(index, 'isChannelingStone', e.target.checked)}
                                                                icon={<GiCrystalBall style={{ fontSize: '3rem' }} />}
                                                                checkedIcon={<GiCrystalBall style={{ color: 'var(--ws-primary-dark)', fontSize: '3rem' }} />}
                                                            />
                                                        }
                                                        label=""
                                                    />
                                                </Tooltip>
                                                <Tooltip title="This item is channeling stone dust">
                                                    <FormControlLabel
                                                        control={
                                                            <Checkbox 
                                                                checked={item.isChannelingStoneDust || false} 
                                                                onChange={(e) => onItemChange(index, 'isChannelingStoneDust', e.target.checked)}
                                                                icon={<GiPowder style={{ fontSize: '3rem' }} />}
                                                                checkedIcon={<GiPowder style={{ color: 'var(--ws-primary-dark)', fontSize: '3rem' }} />}
                                                            />
                                                        }
                                                        label=""
                                                    />
                                                </Tooltip>
                                            </Box>

                                            {/* Channeling Stone color picker */}
                                            {item.isChannelingStone && (
                                                <FormControl fullWidth margin="dense" sx={{ mt: 1 }}>
                                                    <InputLabel id={`stone-color-label-${index}`}>Stone Color</InputLabel>
                                                    <Select
                                                        labelId={`stone-color-label-${index}`}
                                                        value={item.channelingStoneColor || ''}
                                                        onChange={(e) => onItemChange(index, 'channelingStoneColor', e.target.value)}
                                                        label="Stone Color"
                                                    >
                                                        {channelingStones.stones.filter(s => s.color !== 'None').map((stone) => (
                                                            <MenuItem key={stone.color} value={stone.color}>
                                                                {stone.color} (Level {stone.minLevel}+)
                                                            </MenuItem>
                                                        ))}
                                                    </Select>
                                                </FormControl>
                                            )}

                                            {/* Channeling Stone Dust color picker */}
                                            {item.isChannelingStoneDust && (
                                                <FormControl fullWidth margin="dense" sx={{ mt: 1 }}>
                                                    <InputLabel id={`dust-color-label-${index}`}>Dust Color</InputLabel>
                                                    <Select
                                                        labelId={`dust-color-label-${index}`}
                                                        value={item.channelingStoneDustColor || ''}
                                                        onChange={(e) => onItemChange(index, 'channelingStoneDustColor', e.target.value)}
                                                        label="Dust Color"
                                                    >
                                                        {channelingStones.stones.filter(s => s.color !== 'None').map((stone) => (
                                                            <MenuItem key={stone.color} value={stone.color}>
                                                                {stone.color}
                                                            </MenuItem>
                                                        ))}
                                                    </Select>
                                                </FormControl>
                                            )}

                                            {/* Show age info in expanded section */}
                                            {item.ageWhenObtained !== undefined && (
                                                <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
                                                    Owned for: {getItemAge(item)} days
                                                </Typography>
                                            )}
                                        </Box>
                                        
                                        {/* Weapon stats editor */}
                                        {item.isWeapon && (
                                            <Accordion sx={{ mt: 2 }}>
                                                <AccordionSummary expandIcon={<FaExpandAlt />}>
                                                    <Typography variant="h6">Weapon Stats</Typography>
                                                </AccordionSummary>
                                                <AccordionDetails>
                                                    <WeaponStatsEditor
                                                        weaponStats={item.weaponStats}
                                                        onWeaponStatsChange={(stats) => onItemChange(index, 'weaponStats', stats)}
                                                    />
                                                </AccordionDetails>
                                            </Accordion>
                                        )}
                                        
                                        {/* Armor stats editor */}
                                        {item.isArmor && (
                                            <Accordion sx={{ mt: 2 }}>
                                                <AccordionSummary expandIcon={<FaExpandAlt />}>
                                                    <Typography variant="h6">Armor Stats</Typography>
                                                </AccordionSummary>
                                                <AccordionDetails>
                                                    <ArmorStatsEditor
                                                        armorStats={item.armorStats}
                                                        onArmorStatsChange={(stats) => onItemChange(index, 'armorStats', stats)}
                                                    />
                                                </AccordionDetails>
                                            </Accordion>
                                        )}
                                        
                                        {/* Shield stats editor */}
                                        {item.isShield && (
                                            <Accordion sx={{ mt: 2 }}>
                                                <AccordionSummary expandIcon={<FaExpandAlt />}>
                                                    <Typography variant="h6">Shield Stats</Typography>
                                                </AccordionSummary>
                                                <AccordionDetails>
                                                    <ShieldStatsEditor
                                                        shieldStats={item.shieldStats}
                                                        onShieldStatsChange={(stats) => onItemChange(index, 'shieldStats', stats)}
                                                    />
                                                </AccordionDetails>
                                            </Accordion>
                                        )}
                                        
                                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                                            <Button 
                                                onClick={() => onRemoveItem(index)} 
                                                color="error" 
                                                variant="outlined"
                                            >
                                                Delete Item
                                            </Button>
                                        </Box>
                                    </Paper>
                                </AccordionDetails>
                            </Accordion>
                        </Box>
                    );
                    })}
                </>
            ) : (
                // Creatures tab
                <CreaturesList
                    creatures={creatures}
                    expanded={expanded}
                    selectedCreatures={selectedItems}
                    multiDeleteMode={multiDeleteMode}
                    isModalOpen={isModalOpen}
                    creaturesToDelete={itemsToDelete}
                    onAddCreature={onAddCreature}
                    onToggleMultiDeleteMode={onToggleMultiDeleteMode}
                    onAccordionChange={onAccordionChange}
                    onSelectCreature={onSelectItem}
                    onCreatureChange={onCreatureChange}
                    onRemoveCreature={onRemoveCreature}
                    onCloseModal={onCloseModal}
                    onConfirmRemoveCreatures={onConfirmRemoveItems}
                    onReorderCreatures={onReorderCreatures}
                    draggedCreature={draggedCreature}
                    setDraggedCreature={setDraggedCreature}
                    dragOverCreature={dragOverCreature}
                    setDragOverCreature={setDragOverCreature}
                />
            )}
            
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
