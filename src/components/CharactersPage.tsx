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
import styles from './CharactersPage.module.css'; // Import new module CSS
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
    Backdrop,
    useTheme,
    useMediaQuery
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

    // Add state to track sidebar collapse state
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const theme = useTheme();
    const isSmallMobile = useMediaQuery('(max-width:480px)');

    const debounceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
    const prevCharacterRef = useRef<Character | null>(null);
    // Add a state reference to track in-flight changes
    const pendingChangesRef = useRef<{changes: boolean, words?: string[]}>({changes: false});
    // Add a ref to track initial loading to prevent auto-saving on load
    const isInitialLoadRef = useRef<boolean>(true);
    // Track if component has mounted - helps prevent auto-save on first render
    const hasLoadedRef = useRef<boolean>(false);

    // Add an extra state to track UI words separately from Character words
    const [uiWords, setUiWords] = useState<string[]>(["", "", ""]);

    // Add dependency tracking for the previous character state
    const prevCharacterState = useRef<string>('');

    // Effect to sync character words to UI words when character changes
    useEffect(() => {
        if (character.words && Array.isArray(character.words)) {
            setUiWords([...character.words]);
        }
    }, [character.words]);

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

    // Separate function to handle species selection
    const handleSpeciesSelection = (species: string, prevCharacter: Character) => {
        // Get species stats from the data
        const speciesStats = (speciesData as SpeciesStatsData)[species];
        if (!speciesStats) return prevCharacter;
        
        // Keep the existing UI words
        const existingWords = [...uiWords];
        
        // Create updated character with species stats and preserved words
        const updatedCharacter = {
            ...prevCharacter,
            species,
            growthGain: speciesStats.levelStats.growthGain.amount,
            currentHealth: speciesStats.baseStats.health,
            maxHealth: speciesStats.baseStats.health,
            defense: speciesStats.baseStats.defense,
            regenerationRate: speciesStats.baseStats.regeneration,
            currentStamina: speciesStats.baseStats.stamina,
            maxStamina: speciesStats.baseStats.stamina,
            speed: speciesStats.baseStats.speed,
            wordsNum: 3, // Default word count
            words: existingWords // Preserve existing words!
        };
        
        return updatedCharacter;
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        
        if (name === "species" && value) {
            // Handle species selection with dedicated function to preserve words
            setCharacter(prevCharacter => handleSpeciesSelection(value, prevCharacter));
            return;
        }
        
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
            
            // Handle XP changes (calculate level ups)
            if (name === "xp") {
                return levelUp(updatedCharacter);
            }
            
            return updatedCharacter;
        });
    };

    // Function to handle word changes - completely rewritten for robustness
    const handleWordChange = (index: number, value: string) => {
        // Update the UI words state directly
        const newUiWords = [...uiWords];
        newUiWords[index] = value;
        
        // Update UI words state
        setUiWords(newUiWords);
        
        // Also update character words to keep them in sync
        const currentCharacterWords = [...(character.words || ["", "", ""])];
        currentCharacterWords[index] = value;
        
        // Create a new character object with the updated words
        const updatedCharacter = {
            ...character,
            words: currentCharacterWords
        };
        
        // Update the character
        setCharacter(updatedCharacter);
    };

    // Simple, reliable saveCharacter function
    const saveCharacter = async () => {
        // Don't save if character is not properly initialized
        if (!character.species || character.species === '') {
            console.warn("Cannot save: character species is not set");
            setSaveMessage({
                type: 'error',
                text: 'Cannot save: character needs a species'
            });
            return Promise.reject(new Error("Character species not set"));
        }

        // Don't continue if we're already saving
        if (isSaving) {
            console.log("Already saving, skipping duplicate save request");
            return Promise.resolve();
        }

        setIsSaving(true);
        try {
            // Create a deep copy of the character for saving
            const characterToSave = JSON.parse(JSON.stringify(character));
            
            // Always use the latest UI words for saving
            characterToSave.words = [...uiWords];
            
            console.log("Saving character with words:", characterToSave.words);
            
            const characterData = JSON.stringify(characterToSave);
            
            if (selectedFileId && selectedFileId !== '-1') {
                console.log("Updating existing file:", selectedFileId);
                await updateFileInFolder(selectedFileId, characterToSave.name || "unnamed_character", characterData);
                
                // Don't update character state at all after saving
                setSaveMessage({
                    type: 'success',
                    text: 'Character saved successfully!'
                });
            } else {
                console.log("Creating new file");
                setSelectedFileId('-1'); // Temporary ID
                
                try {
                    const fileId = await createFileInFolder(
                        "root", // Use root folder as the parent folder ID
                        characterToSave.name || "unnamed_character",
                        characterData
                    );
                    console.log("New file created with ID:", fileId);
                    
                    // Only update the ID, not any actual character data
                    setSelectedFileId(fileId);
                    
                    // If we're creating a new character, only update the ID
                    if (character.id !== fileId) {
                        setCharacter(prev => ({
                            ...prev,
                            id: fileId
                        }));
                    }
                    
                    setSaveMessage({
                        type: 'success',
                        text: 'New character created!'
                    });
                    
                    if (isCreatingNewCharacter) {
                        setIsCreatingNewCharacter(false);
                    }
                } catch (error) {
                    console.error("Error creating file:", error);
                    setSelectedFileId('');
                    throw error;
                }
            }
            
            return Promise.resolve();
        } catch (error) {
            console.error("Error saving character:", error);
            setSaveMessage({
                type: 'error',
                text: 'Error saving character!'
            });
            return Promise.reject(error);
        } finally {
            setIsSaving(false);
        }
    };

    const debounceSaveCharacter = () => {
        if (debounceTimeout.current) {
            clearTimeout(debounceTimeout.current);
        }
        
        debounceTimeout.current = setTimeout(() => {
            // Check if character has been loaded but not modified yet, using our ref
            if (isInitialLoadRef.current) {
                console.log("Skipping auto-save immediately after load");
                isInitialLoadRef.current = false;
                return;
            }
            
            // Only save if character has a species
            if (character.species && character.species.length > 0) {
                console.log("Auto-saving character...");
                saveCharacter();
            }
        }, 3000); // 3 second debounce
    };

    // Add a dedicated effect to set hasLoaded after the first render completes
    useEffect(() => {
        // If this is the first time component is mounting
        if (!hasLoadedRef.current) {
            console.log("CharacterPage initial mount");
            hasLoadedRef.current = true;
            // Ensure initial load ref is true
            isInitialLoadRef.current = true;
        }
    }, []);

    useEffect(() => {
        // Only auto-save if character has necessary properties and we're signed in
        if (isSignedIn && character.species && character.species.length > 0) {
            // Skip auto-save on initial load or if component just mounted
            if (isInitialLoadRef.current || !hasLoadedRef.current) {
                isInitialLoadRef.current = false;
                console.log("Initial load detected, skipping auto-save");
                // Store current character state to detect actual changes later
                prevCharacterState.current = JSON.stringify(character);
                return;
            }

            // Skip if there are no actual changes by comparing with previous state
            const currentCharacterState = JSON.stringify(character);
            if (prevCharacterState.current === currentCharacterState) {
                console.log("No actual changes detected, skipping auto-save");
                return;
            }

            // Update the previous state reference
            prevCharacterState.current = currentCharacterState;
            
            console.log("Character changed, triggering auto-save");
            debounceSaveCharacter();
        }
        
        // Clean up timeout on unmount
        return () => {
            if (debounceTimeout.current) {
                clearTimeout(debounceTimeout.current);
            }
        };
    }, [character.name, character.species, JSON.stringify(uiWords), isSignedIn]);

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

    const handleSidebarCollapseChange = (collapsed: boolean) => {
        setIsSidebarCollapsed(collapsed);
    };

    return (
        <div className={styles.charactersPageWrapper}>
            <div className={styles.content}>
                <SideBar 
                    character={character} 
                    setCharacter={setCharacter} 
                    setActivePage={setActivePage} 
                    activePage={activePage}
                    onCollapseChange={handleSidebarCollapseChange} 
                />
                <Box 
                    className="main-content"
                    sx={{ 
                        width: '100%',
                        maxWidth: '1200px',
                        padding: '0 16px',
                        marginRight: { 
                            xs: isSmallMobile && isSidebarCollapsed ? '0' : '60px', 
                            sm: '80px', 
                            md: '100px' 
                        }, // Responsive margin based on screen size and sidebar state
                        transition: 'margin-right 0.3s ease', // Smooth transition when sidebar collapses
                        '@media (max-width: 600px)': {
                            padding: '0 8px',
                            marginRight: isSmallMobile && isSidebarCollapsed ? '0' : '60px',
                        }
                    }}>
                    <CharacterNameBar 
                        character={character} 
                        handleChange={handleChange} 
                    />
                    {activePage === "character" && (
                        <SubPageCharacter
                            character={character}
                            finalStats={finalStats}
                            handleChange={handleChange}
                            setCharacter={setCharacter}
                            handleWordChange={handleWordChange} 
                        />
                    )}
                    {activePage === "inventory" && (
                        <SubPageInventory
                            character={character}
                            setCharacter={setCharacter}
                        />
                    )}
                    {activePage === "notes" && (
                        <SubPageNotes
                            character={character}
                            setCharacter={setCharacter}
                        />
                    )}
                    {activePage === "combat" && (
                        <SubPageCombat
                            character={character}
                            finalStats={finalStats}
                            setCharacter={setCharacter}
                        />
                    )}
                    {activePage === "time" && (
                        <SubPageTime
                            character={character}
                            setCharacter={setCharacter}
                        />
                    )}
                </Box>
                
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
            </div>
        </div>
    );
};

export default CharacterPage;