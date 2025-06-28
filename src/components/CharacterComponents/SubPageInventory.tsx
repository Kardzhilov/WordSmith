import React, { useState, useEffect, useRef, useContext } from 'react';
import { Character } from '../../types/Character';
import { Item } from '../../types/Item';
import { Box } from '@mui/material';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import currenciesData from '../../data/currencies.json';
import ChannelingStoneSection from './Inventory/ChannelingStoneSection';
import CurrencySection from './Inventory/CurrencySection';
import InventoryList from './Inventory/InventoryList';
import CurrencyModal from './Inventory/CurrencyModal';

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

    const handleConfirmCurrencyTransaction = (amount: number, currency: string, type: 'add' | 'spend') => {
        if (isNaN(amount) || amount < 0) {
            console.error("Invalid currency amount entered.");
            return;
        }

        let amountInCredits = amount;
        if (currency !== currenciesData.baseCurrency) {
            const exchangeRate = currenciesData.exchangeCurrencies.find(c => c.id === currency)?.rateToCredit;
            if (exchangeRate) {
                amountInCredits = amount * exchangeRate;
            } else {
                console.error("Could not find exchange rate for selected currency.");
                return;
            }
        }

        const currentCredits = character.credits || 0;
        let newCredits = currentCredits;

        if (type === 'add') {
            newCredits = currentCredits + amountInCredits;
        } else { // spend
            if (currentCredits < amountInCredits) {
                setConfirmButtonError("Not enough credits");
                setTimeout(() => setConfirmButtonError(null), 3000);
                return;
            }
            newCredits = currentCredits - amountInCredits;
        }

        const updatedCharacter = { ...character, credits: parseFloat(newCredits.toFixed(2)) };
        setCharacter(updatedCharacter);
        if (saveCharacter) {
            saveCharacter();
        }

        // Reset and close modal
        setIsCurrencyModalOpen(false);
        setCurrencyAmount("0");
        setSelectedCurrency(currenciesData.baseCurrency);
        setTransactionType('add');
        setConfirmButtonError(null);
    };

    const handleCloseCurrencyModal = () => {
        setIsCurrencyModalOpen(false);
        setCurrencyAmount("0");
        setSelectedCurrency(currenciesData.baseCurrency);
        setTransactionType('add');
        setConfirmButtonError(null);
    };

    return (
        <Box sx={boxSx} className="subpage-content">
            <ChannelingStoneSection 
                character={character}
                onStoneChange={handleChannelingStoneChange}
            />
            
            <CurrencySection 
                character={character}
                onManageCurrency={() => setIsCurrencyModalOpen(true)}
            />
            
            <InventoryList
                inventory={inventory}
                expanded={expanded}
                selectedItems={selectedItems}
                multiDeleteMode={multiDeleteMode}
                isModalOpen={isModalOpen}
                itemsToDelete={itemsToDelete}
                onAddItem={addItem}
                onToggleMultiDeleteMode={toggleMultiDeleteMode}
                onAccordionChange={handleAccordionChange}
                onSelectItem={handleSelectItem}
                onItemChange={handleChange}
                onRemoveItem={removeItem}
                onCloseModal={handleCloseModal}
                onConfirmRemoveItems={confirmRemoveItems}
                calculateTotalWeight={calculateTotalWeight}
            />
            
            <CurrencyModal
                isOpen={isCurrencyModalOpen}
                onClose={handleCloseCurrencyModal}
                onConfirmTransaction={handleConfirmCurrencyTransaction}
                currencyAmount={currencyAmount}
                setCurrencyAmount={setCurrencyAmount}
                transactionType={transactionType}
                setTransactionType={setTransactionType}
                selectedCurrency={selectedCurrency}
                setSelectedCurrency={setSelectedCurrency}
                confirmButtonError={confirmButtonError}
            />
        </Box>
    );
};

export default SubPageInventory;
