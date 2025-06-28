import React, { useState, useEffect, useRef, useContext } from 'react';
import { Character } from '../../types/Character';
import { Item } from '../../types/Item';
import { Box, TextField, Button, Paper, Accordion, AccordionSummary, AccordionDetails, Typography, Checkbox, FormControlLabel, Modal, Select, MenuItem, FormControl, InputLabel } from '@mui/material';
import { FaExpandAlt, FaGem } from 'react-icons/fa';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import channelingStones from '../../data/channelingStones.json';
import currenciesData from '../../data/currencies.json';
import { StoneColorCircle } from '../common/StoneColorCircle';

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

    // State for currency modal
    const [isCurrencyModalOpen, setIsCurrencyModalOpen] = useState(false);
    const [currencyAmount, setCurrencyAmount] = useState<string>("0");
    const [transactionType, setTransactionType] = useState<'add' | 'spend'>('add');
    const [selectedCurrency, setSelectedCurrency] = useState<string>(currenciesData.baseCurrency);
    const [confirmButtonError, setConfirmButtonError] = useState<string | null>(null); // For modal error feedback

    const handleChannelingStoneChange = (stoneColor: string) => {
        const updatedCharacter = { ...character, channelingStone: stoneColor };
        setCharacter(updatedCharacter);
        
        // Trigger a save to persist changes
        if (saveCharacter) {
            console.log("Saving channeling stone change...");
            saveCharacter();
        }
    };

    const isStoneAvailable = (stoneMinLevel: number) => {
        return character.level >= stoneMinLevel;
    };

    const getStoneModifier = (stoneColor: string) => {
        const stone = channelingStones.stones.find(stone => stone.color === stoneColor);
        return stone ? stone.modifier : 0;
    };

    const handleChange = (index: number, field: keyof Item, value: string | number | boolean) => {
        const updatedInventory = [...inventory];
        updatedInventory[index] = { ...updatedInventory[index], [field]: value };
        setInventory(updatedInventory);
        
        // Prioritize name and description changes for immediate saves
        const isPriorityField = field === 'name' || field === 'description';
        debounceSaveInventory(updatedInventory, isPriorityField);
    };

    const addItem = () => {
        const newIndex = 0;
        const updatedInventory = [{ name: '', count: 1, carrying: false }, ...inventory];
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
        setSelectedItems([]);
        setMultiDeleteMode(false);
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

    const handleAccordionChange = (index: number) => (_: React.SyntheticEvent, isExpanded: boolean) => {
        setExpanded(isExpanded ? index : false);
    };

    const handleSelectItem = (index: number) => {
        setSelectedItems(prevSelectedItems =>
            prevSelectedItems.includes(index)
                ? prevSelectedItems.filter(item => item !== index)
                : [...prevSelectedItems, index]
        );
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
        if (multiDeleteMode) {
            if (selectedItems.length > 0) {
                // When in delete mode with selected items, show modal to confirm deletion
                setItemsToDelete(selectedItems);
                setIsModalOpen(true);
            } else {
                // Just exit delete mode if nothing selected
                setMultiDeleteMode(false);
            }
        } else {
            // Enter delete mode
            setMultiDeleteMode(true);
            setSelectedItems([]);
        }
    };

    const boxSx = {
        width: '100%',
        maxWidth: '100%',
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

    const handleConfirmCurrencyTransaction = () => {
        const amount = parseFloat(currencyAmount);
        if (isNaN(amount) || amount < 0) {
            // TODO: Show some error to the user (e.g., using a snackbar or alert)
            console.error("Invalid currency amount entered.");
            return;
        }

        let amountInCredits = amount;
        if (selectedCurrency !== currenciesData.baseCurrency) {
            const exchangeRate = currenciesData.exchangeCurrencies.find(c => c.id === selectedCurrency)?.rateToCredit;
            if (exchangeRate) {
                amountInCredits = amount * exchangeRate;
            } else {
                console.error("Could not find exchange rate for selected currency.");
                return;
            }
        }

        const currentCredits = character.credits || 0;
        let newCredits = currentCredits;

        if (transactionType === 'add') {
            newCredits = currentCredits + amountInCredits;
        } else { // spend
            if (currentCredits < amountInCredits) {
                setConfirmButtonError("Not enough credits");
                setTimeout(() => setConfirmButtonError(null), 3000);
                return;
            }
            newCredits = currentCredits - amountInCredits;
        }

        const updatedCharacter = { ...character, credits: parseFloat(newCredits.toFixed(2)) }; // Keep 2 decimal places for credits
        setCharacter(updatedCharacter);
        if (saveCharacter) {
            saveCharacter();
        }

        // Reset and close modal
        setIsCurrencyModalOpen(false);
        setCurrencyAmount("0");
        setSelectedCurrency(currenciesData.baseCurrency);
        setTransactionType('add');
        setConfirmButtonError(null); // Reset error on successful transaction or modal close
    };

    return (
        <Box sx={boxSx} className="subpage-content">
            {/* Channeling Stone Section */}
            <Paper elevation={3} sx={{ p: 2, mb: 3 }}>
                <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    {character.channelingStone && character.channelingStone !== 'None' ? (
                        <span style={{ marginRight: '8px' }}>
                            <StoneColorCircle color={character.channelingStone} size={20} />
                        </span>
                    ) : (
                        <FaGem style={{ marginRight: '8px' }} />
                    )}
                    Channeling Stone
                </Typography>
                <Typography variant="body2" sx={{ mb: 2 }}>
                    Channeling stones allow you to use special combat abilities and empower your words. Higher tier stones reduce stamina cost of abilities.
                </Typography>
                <FormControl fullWidth>
                    <InputLabel id="channeling-stone-label">Stone Color</InputLabel>
                    <Select
                        labelId="channeling-stone-label"
                        value={character.channelingStone || 'None'}
                        onChange={(e) => handleChannelingStoneChange(e.target.value)}
                        label="Stone Color"
                    >
                        {channelingStones.stones.map((stone) => (
                            <MenuItem 
                                key={stone.color} 
                                value={stone.color}
                                disabled={stone.color !== 'None' && !isStoneAvailable(stone.minLevel)}
                                sx={{
                                    fontWeight: stone.color === character.channelingStone ? 'bold' : 'normal'
                                }}
                            >
                                {stone.color === 'None' ? (
                                    <>❌ {stone.color}</>
                                ) : (
                                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                        <StoneColorCircle color={stone.color} size={15} />
                                        {stone.color}
                                        {stone.color !== 'None' && ` (Level ${stone.minLevel}+, Modifier: ${stone.modifier})`}
                                        {stone.color !== 'None' && !isStoneAvailable(stone.minLevel) && ' - Unavailable'}
                                        {stone.color !== 'None' && <StoneColorCircle color={stone.color} size={15} style={{ marginLeft: 4 }} />}
                                    </Box>
                                )}
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>
                {character.channelingStone && character.channelingStone !== 'None' && (
                    <Typography variant="body2" sx={{ mt: 1, fontStyle: 'italic' }}>
                        Your {character.channelingStone} stone provides a modifier of {getStoneModifier(character.channelingStone)} to stamina costs.
                    </Typography>
                )}
            </Paper>

            {/* Currency Section */}
            <Paper elevation={3} sx={{ p: 2, mb: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6">
                        {currenciesData.baseCurrency}: {character.credits?.toFixed(2) || '0.00'}
                    </Typography>
                    <Button variant="outlined" onClick={() => setIsCurrencyModalOpen(true)}>
                        Manage Currency
                    </Button>
                </Box>
                <Typography variant="subtitle1" sx={{ mb: 1, color: 'text.secondary' }}>Exchange Values:</Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
                    {currenciesData.exchangeCurrencies.map(currency => {
                        const amountInOtherCurrency = (character.credits || 0) / currency.rateToCredit;
                        return (
                            <Typography key={currency.id} variant="body2" sx={{ color: 'text.secondary' }}>
                                {currency.name} ({currency.symbol}): {amountInOtherCurrency.toFixed(2)}
                            </Typography>
                        );
                    })}
                </Box>
            </Paper>

            <Typography variant="h6">Total Weight: {calculateTotalWeight()} Kg</Typography>
            <Button onClick={addItem}>Add Item</Button>
            <Button onClick={toggleMultiDeleteMode} color={multiDeleteMode ? "secondary" : "primary"}>
                {multiDeleteMode ? (selectedItems.length === 0 ? "Cancel" : "Delete Selected") : "Multi Delete"}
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
                                    fullWidth 
                                    margin="dense" 
                                />
                                <TextField 
                                    label="Description" 
                                    value={item.description || ''} 
                                    onChange={(e) => handleChange(index, 'description', e.target.value)} 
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
                                        onChange={(e) => handleChange(index, 'count', parseInt(e.target.value) || 1)} 
                                        InputProps={{ inputProps: { min: 1 } }} 
                                        margin="dense" 
                                        sx={{ flex: 1 }}
                                    />
                                    <TextField 
                                        label="Weight (Kg)" 
                                        type="number" // Keep as number for mobile keyboards, but handle parsing carefully
                                        value={item.weight === undefined || item.weight === null ? '' : String(item.weight)} 
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            if (val === "") {
                                                handleChange(index, 'weight', 0); // Set to 0 if cleared
                                            } else {
                                                const parsedValue = parseFloat(val);
                                                // Only update if it's a valid number or can become one (e.g. "0.")
                                                // If parse Fails but it is not empty string then it must be an invalid char, what to do?
                                                // For now, if it's not empty and not NaN, update. Otherwise, could set to 0 or ignore.
                                                if (!isNaN(parsedValue)) {
                                                    handleChange(index, 'weight', parsedValue);
                                                } else if (val === "-") {
                                                    // Allow typing negative for a moment, though weight shouldn't be negative
                                                    // Or handle this by disallowing negative numbers via min attribute if desired
                                                    // For now, let it be, final validation might be elsewhere or on blur.
                                                    // If we want to be strict, we could ignore this onChange event.
                                                }
                                                // If val is something like "0.d", parseFloat results in 0. This is acceptable.
                                            }
                                        }} 
                                        InputProps={{ inputProps: { step: "any" } }} // Allow any decimal
                                        margin="dense" 
                                        sx={{ flex: 1 }}
                                    />
                                </Box>
                                <FormControlLabel
                                    control={<Checkbox checked={item.carrying || false} onChange={(e) => handleChange(index, 'carrying', e.target.checked)} />}
                                    label="Stored away (does not count towards weight)"
                                />
                                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                                    <Button 
                                        onClick={() => removeItem(index)} 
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
                        {itemsToDelete
                            .filter(index => index < inventory.length)
                            .map(index => inventory[index]?.name || "Unnamed item")
                            .join(', ')}
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                        <Button onClick={handleCloseModal} sx={{ mr: 2 }}>Cancel</Button>
                        <Button onClick={confirmRemoveItems} color="error">Delete</Button>
                    </Box>
                </Box>
            </Modal>

            {/* Currency Management Modal */}
            <Modal
                open={isCurrencyModalOpen}
                onClose={() => {
                    setIsCurrencyModalOpen(false);
                    setCurrencyAmount("0"); // Reset on close
                    setSelectedCurrency(currenciesData.baseCurrency); // Reset on close
                    setTransactionType('add'); // Reset on close
                    setConfirmButtonError(null); // Reset error on modal close
                }}
                aria-labelledby="currency-modal-title"
            >
                <Box sx={modalStyle}> 
                    <Typography id="currency-modal-title" variant="h6" component="h2" sx={{ mb: 2 }}>
                        Manage Currency
                    </Typography>

                    <FormControl fullWidth sx={{ mb: 2 }}>
                        <InputLabel id="transaction-type-label">Transaction Type</InputLabel>
                        <Select
                            labelId="transaction-type-label"
                            value={transactionType}
                            label="Transaction Type"
                            onChange={(e) => setTransactionType(e.target.value as 'add' | 'spend')}
                        >
                            <MenuItem value="add">Add</MenuItem>
                            <MenuItem value="spend">Spend</MenuItem>
                        </Select>
                    </FormControl>

                    <FormControl fullWidth sx={{ mb: 2 }}>
                        <InputLabel id="currency-type-label">Currency</InputLabel>
                        <Select
                            labelId="currency-type-label"
                            value={selectedCurrency}
                            label="Currency"
                            onChange={(e) => setSelectedCurrency(e.target.value as string)}
                        >
                            <MenuItem value={currenciesData.baseCurrency}>{currenciesData.baseCurrency}</MenuItem>
                            {currenciesData.exchangeCurrencies.map(c => (
                                <MenuItem key={c.id} value={c.id}>{c.name} ({c.symbol})</MenuItem>
                            ))}
                        </Select>
                    </FormControl>

                    <TextField
                        label="Amount"
                        type="number"
                        value={currencyAmount}
                        onChange={(e) => setCurrencyAmount(e.target.value)}
                        InputProps={{ inputProps: { step: "any", min: "0" } }} // Allow decimals, disallow negative direct input
                        fullWidth
                        sx={{ mb: 2 }}
                    />

                    {selectedCurrency !== currenciesData.baseCurrency && (
                        <Typography variant="body2" sx={{ mb: 2, fontStyle: 'italic' }}>
                            Equivalent to: {((parseFloat(currencyAmount) || 0) * (currenciesData.exchangeCurrencies.find(c => c.id === selectedCurrency)?.rateToCredit || 0)).toFixed(2)} {currenciesData.baseCurrency}
                        </Typography>
                    )}

                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                        <Button onClick={() => {
                            setIsCurrencyModalOpen(false);
                            setCurrencyAmount("0");
                            setSelectedCurrency(currenciesData.baseCurrency);
                            setTransactionType('add');
                            setConfirmButtonError(null); // Also reset error on cancel
                        }} sx={{ mr: 2 }}>Cancel</Button>
                        <Button 
                            onClick={handleConfirmCurrencyTransaction} 
                            variant="contained" 
                            color={confirmButtonError ? 'error' : 'primary'}
                        >
                            {confirmButtonError || 'Confirm'}
                        </Button>
                    </Box>
                </Box>
            </Modal>
        </Box>
    );
};

export default SubPageInventory;
