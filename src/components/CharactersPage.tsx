import { useEffect, useState, useRef, useContext } from "react";
import SideBar from './CharacterComponents/SideBar.tsx';
import CharacterNameBar from './CharacterComponents/CharacterNameBar.tsx'; // Import the new component
import SubPageCharacter from './CharacterComponents/SubPageCharacter.tsx'; // Import the new component
import SubPageInventory from './CharacterComponents/SubPageInventory.tsx'; // Import the new component
import SubPageNotes from './CharacterComponents/SubPageNotes.tsx'; // Import the new component
import SubPageCombat from './CharacterComponents/SubPageCombat.tsx'; // Import the new component
import SubPageTime from './CharacterComponents/SubPageTime.tsx'; // Import the new component
import CharacterBasicActions from './CharacterComponents/CharacterBasicActions.tsx'; // Import the new component

import { levelUp } from '../services/characterService';
import { createFileInFolder, updateFileInFolder } from "../logic/utils/gapiUtils";
import { Character } from "../types/Character";
import { SpeciesStatsData } from '../types/speciesType';

import { AuthContext } from "./contexts/AuthContextProvider";

import speciesData from '../data/speciesStartStats.json';
import './CharacterPage.css'; // Import the CSS file
import { ActiveCharacterContext } from "./contexts/ActiveCharacter";
import { 
    Modal, 
    Button, 
    IconButton, 
    Paper, 
    TextField, 
    MenuItem, 
    Box, 
    Snackbar, 
    Alert, 
    CircularProgress,
    Backdrop
} from '@mui/material';

// Character property keys that should be numeric
const numericProps = ['level', 'xp', 'growth', 'growthGain', 'currentHealth', 'maxHealth', 
                       'defense', 'regenerationRate', 'currentStamina', 'maxStamina', 'speed'] as const;

type NumericPropKey = typeof numericProps[number];

// String property keys
const stringProps = ['name', 'species'] as const;
type StringPropKey = typeof stringProps[number];

const CharacterPage = () => {
    const { character, setCharacter, selectedFileId, setSelectedFileId, isLoading, isCreatingNewCharacter, setIsCreatingNewCharacter } = useContext(ActiveCharacterContext);
    const [isSaving, setIsSaving] = useState(false);
    const [saveMessage, setSaveMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);
    
    const [activePage, setActivePage] = useState<
        "character" | "inventory" | "notes" | "combat" | "time"
    >( "character" );

    const { isSignedIn } = useContext(AuthContext); 

    const debounceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
    const prevCharacterRef = useRef<Character | null>(null);

    // Ensure the character has all required properties initialized
    useEffect(() => {
        const initializedCharacter = { ...character };
        let needsUpdate = false;

        // Check if any required properties are undefined and set defaults
        if (!initializedCharacter.words) {
            initializedCharacter.words = ["", "", ""];
            initializedCharacter.wordsNum = 3;
            needsUpdate = true;
        }

        if (initializedCharacter.species === undefined) {
            initializedCharacter.species = "";
            needsUpdate = true;
        }

        // Initialize other potentially undefined numeric properties
        numericProps.forEach(prop => {
            if (initializedCharacter[prop] === undefined) {
                initializedCharacter[prop] = 0;
                needsUpdate = true;
            }
        });

        // Update the character if any properties were initialized
        if (needsUpdate) {
            setCharacter(initializedCharacter);
        }
    }, [character, setCharacter]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        
        setCharacter(prevCharacter => {
            // Create a deep copy of the previous character
            const updatedCharacter = { ...prevCharacter };
            
            // Always ensure these objects exist
            updatedCharacter.words = updatedCharacter.words || ["", "", ""];
            updatedCharacter.notes = updatedCharacter.notes || { appearance: '', backstory: '', other: '' };
            updatedCharacter.modifiers = updatedCharacter.modifiers || {
                maxHealth: 0, defense: 0, regenerationRate: 0, maxStamina: 0, speed: 0, wordsNum: 0,
                levelStats: {
                    growth: { amount: 0 }, growthGainedAsBonus: { amount: 0 }, growthGain: { amount: 0 },
                    health: { cost: 0, amount: 0 }, stamina: { cost: 0, amount: 0 }, 
                    regeneration: { cost: 0, amount: 0 }, speed: { cost: 0, amount: 0 }, 
                    defense: { cost: 0, amount: 0 }
                }
            };
            
            // Handle different property types
            if (numericProps.includes(name as NumericPropKey)) {
                // Handle numeric values (parse as number or default to 0)
                (updatedCharacter as any)[name] = value === '' ? 0 : parseInt(value) || 0;
            } else {
                // Handle string values (use empty string if undefined)
                (updatedCharacter as any)[name] = value || '';
            }

            // Special handling for species selection
            if (name === "species" && value) {
                const speciesStats = (speciesData as SpeciesStatsData)[value];
                if (speciesStats) {
                    // Set character stats based on species data
                    updatedCharacter.growthGain = speciesStats.levelStats.growthGain.amount;
                    updatedCharacter.currentHealth = speciesStats.baseStats.health;
                    updatedCharacter.maxHealth = speciesStats.baseStats.health;
                    updatedCharacter.defense = speciesStats.baseStats.defense;
                    updatedCharacter.regenerationRate = speciesStats.baseStats.regeneration;
                    updatedCharacter.currentStamina = speciesStats.baseStats.stamina;
                    updatedCharacter.maxStamina = speciesStats.baseStats.stamina;
                    updatedCharacter.speed = speciesStats.baseStats.speed;
                    
                    // Initialize words array with default values
                    const wordsNum = 3; // Default word count
                    updatedCharacter.wordsNum = wordsNum;
                    updatedCharacter.words = new Array(wordsNum).fill("");
                }
            }
            
            // Handle XP changes (calculate level ups)
            if (name === "xp") {
                return levelUp(updatedCharacter);
            }
            
            return updatedCharacter;
        });
    };

    // Add this function to handle word changes
    const handleWordChange = (index: number, value: string) => {
        setCharacter(prevCharacter => {
            // Create a deep copy to avoid modifying the previous state directly
            const updatedCharacter = JSON.parse(JSON.stringify(prevCharacter));
            
            // Ensure words array exists
            if (!updatedCharacter.words) {
                updatedCharacter.words = new Array(updatedCharacter.wordsNum || 3).fill("");
            }
            
            // Update the specific word
            updatedCharacter.words[index] = value;
            
            // Log the update for debugging
            console.log(`Updating word at index ${index} to "${value}"`);
            console.log("Updated character words:", updatedCharacter.words);
            
            return updatedCharacter;
        });
    };

    const saveCharacter = async () => {
        // Don't save if character is not properly initialized
        if (!character.species || character.species === '' || !character.words) {
            console.warn("Cannot save: character is not fully initialized", character);
            setSaveMessage({
                type: 'error',
                text: 'Cannot save: character is not fully initialized'
            });
            return;
        }

        setIsSaving(true);
        try {
            const characterData = JSON.stringify(character);
            
            // Wait for pending file ID operations
            if (selectedFileId === '-1') {
                await new Promise(resolve => setTimeout(resolve, 10));
            }
                
            if (selectedFileId && selectedFileId !== '-1') {
                console.log("Updating existing character file:", selectedFileId);
                // Update the existing file
                await updateFileInFolder(characterData, character.name || "unnamed_character", selectedFileId);
                setCharacter({
                    ...character,
                    id: selectedFileId // Ensure the id is set when updating
                });
                setSaveMessage({
                    type: 'success',
                    text: 'Character saved successfully!'
                });
            } else {
                console.log("Creating new character file");
                setSelectedFileId('-1'); // Set a temporary ID to indicate file creation in progress
                // Create a new file
                const fileId = await createFileInFolder(characterData, character.name || "unnamed_character");
                console.log("New character file created with ID:", fileId);
                setSelectedFileId(fileId); // Set the new file ID as the selected file
                setCharacter({
                    ...character,
                    id: fileId // Set the id property
                });
                setSaveMessage({
                    type: 'success',
                    text: 'New character created!'
                });
            }
            
            // After successful save, we're no longer creating a new character
            if (isCreatingNewCharacter) {
                setIsCreatingNewCharacter(false);
            }
        } catch (error) {
            console.error("Error saving character:", error);
            setSaveMessage({
                type: 'error',
                text: 'Error saving character!'
            });
        } finally {
            setIsSaving(false);
        }
    };

    const debounceSaveCharacter = () => {
        if (debounceTimeout.current) {
            clearTimeout(debounceTimeout.current);
        }
        
        debounceTimeout.current = setTimeout(() => {
            // Only save if the character has changed and has required fields
            if (character.species && character.species.length > 0 && 
                JSON.stringify(character) !== JSON.stringify(prevCharacterRef.current)) {
                console.log("Auto-saving character...");
                saveCharacter();
                prevCharacterRef.current = character;
            }
        }, 2000); // 2 second debounce
    };

    useEffect(() => {
        // Only auto-save if character has necessary properties and we're signed in
        if (isSignedIn && character.species && character.species.length > 0) {
            debounceSaveCharacter();
        }
        
        // Clean up timeout on unmount
        return () => {
            if (debounceTimeout.current) {
                clearTimeout(debounceTimeout.current);
            }
        };
    }, [character, isSignedIn]);

    const getFinalStat = (baseStat: number, modifier?: number) => {
        return (baseStat || 0) + (modifier || 0);
    };

    const calculateFinalStats = (character: Character) => {
        // Handle potentially undefined values
        const maxHealth = character.maxHealth || 0;
        const defense = character.defense || 0;
        const regenerationRate = character.regenerationRate || 0;
        const maxStamina = character.maxStamina || 0;
        const speed = character.speed || 0;
        
        // Handle potentially undefined modifiers
        const modifiers = character.modifiers || {
            maxHealth: 0, defense: 0, regenerationRate: 0, maxStamina: 0, speed: 0
        };
        
        return {
            maxHealth: getFinalStat(maxHealth, modifiers.maxHealth),
            defense: getFinalStat(defense, modifiers.defense),
            regenerationRate: getFinalStat(regenerationRate, modifiers.regenerationRate),
            maxStamina: getFinalStat(maxStamina, modifiers.maxStamina),
            speed: getFinalStat(speed, modifiers.speed)
        };
    };

    // Calculate the final stats with proper null/undefined handling
    const finalStats = calculateFinalStats(character);
    
    const handleCloseSnackbar = () => {
        setSaveMessage(null);
    };

    return (
        <Paper elevation={0} sx={{mt: 'auto', height: 'calc(100vh - 64px)', overflow: 'auto', position: 'relative'}}>
            <SideBar character={character} setCharacter={setCharacter} setActivePage={setActivePage} activePage={activePage} />
            <CharacterNameBar 
                character={character} 
                handleChange={handleChange} 
            />
            {activePage === 'character' && (
                <SubPageCharacter
                    character={character}
                    finalStats={finalStats}
                    handleChange={handleChange}
                    setCharacter={setCharacter}
                    handleWordChange={handleWordChange} 
                />
            )}
            {activePage === 'inventory' && (
                <SubPageInventory
                    character={character}
                    setCharacter={setCharacter}
                />
            )}
            {activePage === 'notes' && (
                <SubPageNotes
                    character={character}
                    setCharacter={setCharacter}
                />
            )}
            {activePage === 'combat' && (
                <SubPageCombat
                    character={character}
                    finalStats={finalStats}
                    setCharacter={setCharacter}
                />
            )}
            {activePage === 'time' && (
                <SubPageTime
                    character={character}
                    setCharacter={setCharacter}
                />
            )}
            
            {/* Small saving indicator (only visible when saving) */}
            {isSaving && (
                <Box 
                    sx={{
                        position: 'fixed',
                        bottom: '20px',
                        right: '20px',
                        display: 'flex',
                        alignItems: 'center',
                        backgroundColor: 'rgba(0, 0, 0, 0.6)',
                        color: 'white',
                        padding: '8px 16px',
                        borderRadius: '20px',
                        boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
                        zIndex: 1000
                    }}
                >
                    <CircularProgress size={20} sx={{ color: 'white', marginRight: '10px' }} />
                    <span>Saving...</span>
                </Box>
            )}
            
            {/* Snackbar for save notifications */}
            <Snackbar 
                open={saveMessage !== null} 
                autoHideDuration={4000} 
                onClose={handleCloseSnackbar}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            >
                <Alert 
                    onClose={handleCloseSnackbar} 
                    severity={saveMessage?.type || 'info'} 
                    sx={{ width: '100%' }}
                >
                    {saveMessage?.text || ''}
                </Alert>
            </Snackbar>
        </Paper>
    );
};

export default CharacterPage;