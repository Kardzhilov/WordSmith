import React, { useState, useEffect, useRef, useContext } from 'react';
import { Character } from '../../types/Character';
import { Item } from '../../types/Item';
import { Creature } from '../../types/Creature';
import { Box } from '@mui/material';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import currenciesData from '../../data/currencies.json';
import ChannelingStoneSection from './Inventory/ChannelingStoneSection';
import CurrencySection from './Inventory/CurrencySection';
import InventoryList from './Inventory/InventoryList';
import CurrencyModal from './Inventory/CurrencyModal';
import logger from '../../utils/logger';

interface SubPageInventoryProps {
    character: Character;
    setCharacter: (character: Character) => void;
}

const SubPageInventory: React.FC<SubPageInventoryProps> = ({ character, setCharacter }) => {
    const [inventory, setInventory] = useState<Item[]>(character.inventory || []);
    const [creatures, setCreatures] = useState<Creature[]>(character.creatures || []);
    const [expanded, setExpanded] = useState<number | false>(false);
    const [selectedItems, setSelectedItems] = useState<number[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [itemsToDelete, setItemsToDelete] = useState<number[]>([]);
    const [multiDeleteMode, setMultiDeleteMode] = useState(false);
    const debounceTimeout = useRef<NodeJS.Timeout | null>(null);
    const { saveCharacter } = useContext(ActiveCharacterContext);
    
    // Use refs to store latest values without causing re-renders
    const characterRef = useRef(character);
    const inventoryRef = useRef(inventory);
    const creaturesRef = useRef(creatures);
    const setCharacterRef = useRef(setCharacter);
    const saveCharacterRef = useRef(saveCharacter);

    // Update refs when values change
    useEffect(() => {
        characterRef.current = character;
    }, [character]);

    useEffect(() => {
        inventoryRef.current = inventory;
    }, [inventory]);

    useEffect(() => {
        creaturesRef.current = creatures;
    }, [creatures]);

    useEffect(() => {
        setCharacterRef.current = setCharacter;
    }, [setCharacter]);

    useEffect(() => {
        saveCharacterRef.current = saveCharacter;
    }, [saveCharacter]);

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
            logger.debug("Saving channeling stone change...");
            saveCharacter();
        }
    };

    const handleChange = (index: number, field: keyof Item, value: Item[keyof Item]) => {
        const updatedInventory = [...inventory];
        updatedInventory[index] = { ...updatedInventory[index], [field]: value };
        setInventory(updatedInventory);
        
        // Prioritize name and description changes for immediate saves
        const isPriorityField = field === 'name' || field === 'description';
        debounceSaveInventory(updatedInventory, isPriorityField);
    };

    const addItem = () => {
        const newIndex = 0;
        const newItem: Item = { 
            name: '', 
            count: 1, 
            carrying: false,
            ageWhenObtained: character.age || 0 // Set age when obtained
        };
        const updatedInventory = [newItem, ...inventory];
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

    // Creature management functions
    const handleCreatureChange = (index: number, field: keyof Creature, value: string | number | boolean) => {
        const updatedCreatures = [...creatures];
        updatedCreatures[index] = { ...updatedCreatures[index], [field]: value };
        setCreatures(updatedCreatures);
        
        // Prioritize name and description changes for immediate saves
        const isPriorityField = field === 'name' || field === 'description';
        debounceSaveCreatures(updatedCreatures, isPriorityField);
    };

    const addCreature = () => {
        const newIndex = 0;
        const newCreature: Creature = { 
            name: '', 
            count: 1,
            ageWhenObtained: character.age || 0 // Set age when obtained
        };
        const updatedCreatures = [newCreature, ...creatures];
        setCreatures(updatedCreatures);
        setExpanded(newIndex);
        
        debounceSaveCreatures(updatedCreatures, true);
    };

    const removeCreature = (indexes: number | number[]) => {
        const updatedCreatures = creatures.filter((_, i) => !Array.isArray(indexes) ? i !== indexes : !indexes.includes(i));
        setCreatures(updatedCreatures);
        
        debounceSaveCreatures(updatedCreatures, true);
    };

    // Reorder functions for drag-and-drop
    const reorderItems = (sourceIndex: number, destinationIndex: number) => {
        const updatedInventory = [...inventory];
        const [removed] = updatedInventory.splice(sourceIndex, 1);
        updatedInventory.splice(destinationIndex, 0, removed);
        
        setInventory(updatedInventory);
        debounceSaveInventory(updatedInventory, true);
    };

    const reorderCreatures = (sourceIndex: number, destinationIndex: number) => {
        const updatedCreatures = [...creatures];
        const [removed] = updatedCreatures.splice(sourceIndex, 1);
        updatedCreatures.splice(destinationIndex, 0, removed);
        
        setCreatures(updatedCreatures);
        debounceSaveCreatures(updatedCreatures, true);
    };

    const saveInventory = (updatedInventory: Item[]) => {
        // Only update if the inventory actually changed to prevent infinite loops
        const currentInventory = character.inventory || [];
        
        // More robust comparison that checks actual content differences
        const isDifferent = currentInventory.length !== updatedInventory.length ||
            currentInventory.some((item, index) => {
                const updatedItem = updatedInventory[index];
                return !updatedItem || 
                    item.name !== updatedItem.name ||
                    item.description !== updatedItem.description ||
                    item.count !== updatedItem.count ||
                    item.weight !== updatedItem.weight ||
                    item.carrying !== updatedItem.carrying;
            });
        
        if (isDifferent) {
            // Update the character with the new inventory
            const updatedCharacter = { ...character, inventory: updatedInventory };
            setCharacter(updatedCharacter);
            
            // Trigger a save to persist changes
            if (saveCharacter) {
                logger.debug("Saving inventory changes...");
                saveCharacter();
            }
        }
    };

    const saveCreatures = (updatedCreatures: Creature[]) => {
        // Only update if the creatures actually changed to prevent infinite loops
        const currentCreatures = character.creatures || [];
        
        // More robust comparison that checks actual content differences
        const isDifferent = currentCreatures.length !== updatedCreatures.length ||
            currentCreatures.some((creature, index) => {
                const updatedCreature = updatedCreatures[index];
                return !updatedCreature || 
                    creature.name !== updatedCreature.name ||
                    creature.description !== updatedCreature.description ||
                    creature.count !== updatedCreature.count ||
                    creature.rarity !== updatedCreature.rarity;
            });
        
        if (isDifferent) {
            // Update the character with the new creatures
            const updatedCharacter = { ...character, creatures: updatedCreatures };
            setCharacter(updatedCharacter);
            
            // Trigger a save to persist changes
            if (saveCharacter) {
                logger.debug("Saving creatures changes...");
                saveCharacter();
            }
        }
    };

    const debounceSaveCreatures = (updatedCreatures: Creature[], isPriority: boolean = false) => {
        if (debounceTimeout.current) {
            clearTimeout(debounceTimeout.current);
        }
        
        // Use a shorter debounce time for name and description changes
        const debounceTime = isPriority ? 500 : 1500;
        
        debounceTimeout.current = setTimeout(() => {
            saveCreatures(updatedCreatures);
        }, debounceTime) as unknown as NodeJS.Timeout;
    };

    const debounceSaveInventory = (updatedInventory: Item[], isPriority: boolean = false) => {
        if (debounceTimeout.current) {
            clearTimeout(debounceTimeout.current);
        }
        
        // Use a shorter debounce time for name and description changes
        const debounceTime = isPriority ? 500 : 1500; // Reduced from 1000ms to 500ms for priority
        
        debounceTimeout.current = setTimeout(() => {
            saveInventory(updatedInventory);
        }, debounceTime) as unknown as NodeJS.Timeout;
    };

    useEffect(() => {
        // Only update inventory when character prop changes from external source
        // Use a more robust comparison to avoid unnecessary updates
        const characterInventory = character.inventory || [];
        const currentInventory = inventory;
        
        // Only update if the arrays are actually different (not just different references)
        const isDifferent = characterInventory.length !== currentInventory.length ||
            characterInventory.some((item, index) => {
                const currentItem = currentInventory[index];
                return !currentItem || 
                    item.name !== currentItem.name ||
                    item.description !== currentItem.description ||
                    item.count !== currentItem.count ||
                    item.weight !== currentItem.weight ||
                    item.carrying !== currentItem.carrying;
            });
        
        if (isDifferent) {
            setInventory(characterInventory);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Intentionally syncs from external character.inventory only; adding local inventory state would cause unnecessary reruns
    }, [character.inventory]);

    useEffect(() => {
        // Only update creatures when character prop changes from external source
        // Use a more robust comparison to avoid unnecessary updates
        const characterCreatures = character.creatures || [];
        const currentCreatures = creatures;
        
        // Only update if the arrays are actually different (not just different references)
        const isDifferent = characterCreatures.length !== currentCreatures.length ||
            characterCreatures.some((creature, index) => {
                const currentCreature = currentCreatures[index];
                return !currentCreature || 
                    creature.name !== currentCreature.name ||
                    creature.description !== currentCreature.description ||
                    creature.count !== currentCreature.count ||
                    creature.rarity !== currentCreature.rarity;
            });
        
        if (isDifferent) {
            setCreatures(characterCreatures);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Intentionally syncs from external character.creatures only; adding local creatures state would cause unnecessary reruns
    }, [character.creatures]);

    // Cleanup effect to save any pending changes when component unmounts
    useEffect(() => {
        return () => {
            // Clear any pending debounce timeout and save immediately if there are changes
            if (debounceTimeout.current) {
                clearTimeout(debounceTimeout.current);
                // Save the current inventory and creatures state immediately on unmount
                const updatedCharacter = { 
                    ...characterRef.current, 
                    inventory: inventoryRef.current,
                    creatures: creaturesRef.current
                };
                setCharacterRef.current(updatedCharacter);
                if (saveCharacterRef.current) {
                    logger.debug("Saving inventory and creatures changes on unmount...");
                    saveCharacterRef.current();
                }
            }
        };
    }, []); // No dependencies to avoid circular updates

    // Save changes when page visibility changes (tab switch, minimize, etc.)
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.hidden && debounceTimeout.current) {
                // Page is being hidden, save immediately
                clearTimeout(debounceTimeout.current);
                const updatedCharacter = { 
                    ...characterRef.current, 
                    inventory: inventoryRef.current,
                    creatures: creaturesRef.current
                };
                setCharacterRef.current(updatedCharacter);
                if (saveCharacterRef.current) {
                    logger.debug("Saving inventory and creatures changes on visibility change...");
                    saveCharacterRef.current();
                }
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, []); // No dependencies to avoid circular updates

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
        const raw = inventory.reduce((total, item) => {
            if (item.carrying) return total;
            const itemWeight = item.weight || 0;
            const itemCount = item.count || 1;
            return total + (itemWeight * itemCount);
        }, 0);
        return Math.round(raw * 100) / 100;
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
            logger.error("Invalid currency amount entered.");
            return;
        }

        let amountInCredits = amount;
        if (currency !== currenciesData.baseCurrency) {
            const exchangeRate = currenciesData.exchangeCurrencies.find(c => c.id === currency)?.rateToCredit;
            if (exchangeRate) {
                amountInCredits = amount * exchangeRate;
            } else {
                logger.error("Could not find exchange rate for selected currency.");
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
                inventory={inventory}
                onStoneChange={handleChannelingStoneChange}
            />
            
            <CurrencySection 
                character={character}
                onManageCurrency={() => setIsCurrencyModalOpen(true)}
            />
            
            <InventoryList
                character={character}
                inventory={inventory}
                creatures={creatures}
                expanded={expanded}
                selectedItems={selectedItems}
                multiDeleteMode={multiDeleteMode}
                isModalOpen={isModalOpen}
                itemsToDelete={itemsToDelete}
                onAddItem={addItem}
                onAddCreature={addCreature}
                onToggleMultiDeleteMode={toggleMultiDeleteMode}
                onAccordionChange={handleAccordionChange}
                onSelectItem={handleSelectItem}
                onItemChange={handleChange}
                onCreatureChange={handleCreatureChange}
                onRemoveItem={removeItem}
                onRemoveCreature={removeCreature}
                onCloseModal={handleCloseModal}
                onConfirmRemoveItems={confirmRemoveItems}
                onReorderItems={reorderItems}
                onReorderCreatures={reorderCreatures}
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
