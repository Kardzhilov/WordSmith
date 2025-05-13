import { useEffect, useState, useRef, useContext, lazy, Suspense } from "react";
import SideBar from './CharacterComponents/SideBar.tsx';
import CharacterNameBar from './CharacterComponents/CharacterNameBar.tsx';
import LazyLoadFallback from './common/LazyLoadFallback';

// Lazy load subcomponents
const SubPageCharacter = lazy(() => import('./CharacterComponents/SubPageCharacter'));
const SubPageInventory = lazy(() => import('./CharacterComponents/SubPageInventory'));
const SubPageNotes = lazy(() => import('./CharacterComponents/SubPageNotes'));
const SubPageCombat = lazy(() => import('./CharacterComponents/SubPageCombat'));
const SubPageTime = lazy(() => import('./CharacterComponents/SubPageTime'));
const PartyPage = lazy(() => import('./PartyPage'));

import { processXpGain } from '../services/characterService';
// import { forceTokenExpiration } from "../logic/utils/gapiUtils";
import { Character } from "../types/Character";
import { SpeciesStatsData } from '../types/speciesType';
import speciesData from '../data/speciesStartStats.json';

import { ActiveCharacterContext } from './contexts/ActiveCharacter.tsx';
import { AuthContext } from './contexts/AuthContextProvider';
import styles from './CharactersPage.module.css';

import {
    Box,
    useMediaQuery,
    Alert,
    Snackbar,
    CircularProgress
} from "@mui/material";

// Character property keys that should be numeric
const numericProps = ['level', 'xp', 'growth', 'growthGain', 'currentHealth', 'maxHealth', 
                       'defense', 'regenerationRate', 'currentStamina', 'maxStamina', 'speed'] as const;

type NumericPropKey = typeof numericProps[number];

// Define props interface for CharacterPage
interface CharactersPageProps {
  subpage?: string;
}

const CharacterPage = ({ subpage }: CharactersPageProps) => {
    const { 
        character, 
        setCharacter, 
        saveCharacter, 
        isSaving, 
        isCreatingNewCharacter, 
        finishCreatingCharacter 
    } = useContext(ActiveCharacterContext);
    const [saveMessage, setSaveMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);
    
    const [activePage, setActivePage] = useState<
        "character" | "inventory" | "notes" | "combat" | "time" | "party"
    >(subpage === "party" ? "party" : "character");

    const { isSignedIn } = useContext(AuthContext); 

    // Add state to track sidebar collapse state
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const isSmallMobile = useMediaQuery('(max-width:480px)');

    const debounceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
    // Add a ref to track initial loading to prevent auto-saving on load
    const isInitialLoadRef = useRef<boolean>(true);
    // Track if component has mounted - helps prevent auto-save on first render
    const hasLoadedRef = useRef<boolean>(false);
    // Track previous party ID to detect changes
    const prevPartyIdRef = useRef<string | undefined>(undefined);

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

    // Comment out unused function
    /*
    const handleSpeciesSelection = (species: string, prevCharacter: Character) => {
        console.log(`Species selection: ${species}`, { prevCharacter });
        
        // Get species stats from the data
        const speciesStats = (speciesData as SpeciesStatsData)[species];
        if (!speciesStats) {
            console.error(`No stats found for species: ${species}`);
            return prevCharacter;
        }
        
        console.log(`Setting stats for species: ${species}`, speciesStats);
        
        // Keep the existing UI words
        const existingWords = [...uiWords];
        
        // Create updated character with species stats and preserved words
        const updatedCharacter = {
            ...prevCharacter,
            species,
            level: 1, // Always start at level 1
            xp: 0, // Reset XP
            growthGain: speciesStats.levelStats.growthGain.amount, // Set growthGain for future level-ups
            growth: 0, // Start with 0 growth points at level 1
            currentHealth: speciesStats.baseStats.health,
            maxHealth: speciesStats.baseStats.health,
            defense: speciesStats.baseStats.defense,
            regenerationRate: speciesStats.baseStats.regeneration,
            currentStamina: speciesStats.baseStats.stamina,
            maxStamina: speciesStats.baseStats.stamina,
            speed: speciesStats.baseStats.speed,
            wordsNum: 3, // Default word count for level 1
            words: existingWords.length > 0 ? existingWords : ["", "", ""] // Preserve existing words or initialize
        };
        
        console.log("Updated character after species selection:", updatedCharacter);
        
        return updatedCharacter;
    };
    */

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        
        console.log(`handleChange: ${name} = ${value}`);
        
        if (name === "species" && value) {
            console.log(`Handling species selection: ${value}`);
            
            // Get species stats
            const speciesStats = (speciesData as SpeciesStatsData)[value];
            if (!speciesStats) {
                console.error(`No stats found for species: ${value}`);
                return;
            }
            
            // Direct update for species changes - this creates a completely new character
            // with the selected species stats
            const updatedCharacter = {
                ...character,
                species: value,
                level: 1, // Always start at level 1
                xp: 0, // Reset XP
                growthGain: speciesStats.levelStats.growthGain.amount, // Set growthGain for future level-ups
                growth: 0, // Start with 0 growth points at level 1
                currentHealth: speciesStats.baseStats.health,
                maxHealth: speciesStats.baseStats.health,
                defense: speciesStats.baseStats.defense,
                regenerationRate: speciesStats.baseStats.regeneration,
                currentStamina: speciesStats.baseStats.stamina,
                maxStamina: speciesStats.baseStats.stamina,
                speed: speciesStats.baseStats.speed,
                wordsNum: 3, // Default word count for level 1
                words: character.words?.length > 0 ? character.words : ["", "", ""]
            };
            
            console.log("Directly setting character with species:", updatedCharacter);
            setCharacter(updatedCharacter);
            return;
        }
        
        if (name === "name") {
            console.log(`Setting name to: ${value}`);
            // Direct update for name changes
            setCharacter({
                ...character,
                name: value
            });
            return;
        }
        
        // Standard field updates for other fields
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
                return processXpGain(updatedCharacter);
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

    const debounceSaveCharacter = () => {
        if (debounceTimeout.current) {
            clearTimeout(debounceTimeout.current);
        }
        
        // Use a longer debounce period for new characters
        const debounceTime = character.id ? 3000 : 5000; // 5 seconds for new characters, 3 seconds for existing
        
        debounceTimeout.current = setTimeout(() => {
            // Check if character has been loaded but not modified yet, using our ref
            if (isInitialLoadRef.current) {
                console.log("Skipping auto-save immediately after load");
                isInitialLoadRef.current = false;
                return;
            }
            
            // Skip saving if we're still in the process of creating a new character
            // and either the name or species is not set yet
            if (isCreatingNewCharacter && (!character.species || !character.name)) {
                console.log("Skipping auto-save: still creating new character");
                return;
            }
            
            // Only save if character has a species and name
            if (character.species && character.species.length > 0 && character.name && character.name.length > 0) {
                console.log(`Auto-saving character${character.id ? ' (update)' : ' (new)'}...`);
                
                // Use context's saveCharacter and handle UI states
                saveCharacter()
                    .then(() => {
                        // Success message
                        const isNew = !character.id;
                        setSaveMessage({
                            type: 'success',
                            text: isNew 
                                ? `Character ${character.name} created successfully!` 
                                : 'Character saved successfully!'
                        });
                    })
                    .catch(error => {
                        console.error("Error in auto-save:", error);
                        // Error message
                        setSaveMessage({
                            type: 'error',
                            text: 'Error saving character!'
                        });
                    });
            } else {
                console.log("Skipping auto-save: character missing name or species");
            }
        }, debounceTime);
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

    // Effect to set active page based on subpage prop
    useEffect(() => {
        if (subpage === "party") {
            setActivePage("party");
        }
    }, [subpage]);

    // Add effect to track isCreatingNewCharacter changes
    useEffect(() => {
        console.log("isCreatingNewCharacter changed:", isCreatingNewCharacter);
        
        // If we're in creation mode, make sure the active page is 'character'
        if (isCreatingNewCharacter && activePage !== "character") {
            setActivePage("character");
        }
    }, [isCreatingNewCharacter, activePage]);

    // Effect to turn off isCreatingNewCharacter once character has name and species
    useEffect(() => {
        if (isCreatingNewCharacter && character.name && character.species) {
            console.log("Character has name and species, turning off creation mode");
            // Only turn off creation mode after a slight delay to ensure we're done with initial setup
            const timer = setTimeout(() => {
                console.log("Turning off creation mode");
                finishCreatingCharacter(); // Use our custom function instead of direct state update
            }, 1000);
            return () => clearTimeout(timer);
        }
    }, [isCreatingNewCharacter, character.name, character.species, finishCreatingCharacter]);

    // Effect to track character changes during creation
    useEffect(() => {
        if (isCreatingNewCharacter) {
            console.log("Character state during creation:", {
                name: character.name,
                species: character.species,
                level: character.level,
                maxHealth: character.maxHealth
            });
        }
    }, [character, isCreatingNewCharacter]);

    // Effect to check if party page should be active
    useEffect(() => {
        // Only handle redirection if we're on the party page
        if (activePage !== "party") {
            return;
        }

        // Get current party ID
        const currentPartyId = character?.parties?.activePartyId;
        
        // If we had a party before, but now it's gone, redirect to character page
        if (prevPartyIdRef.current && !currentPartyId) {
            console.log('Party was removed, switching to character page');
            setActivePage("character");
        }
        
        // Update previous party ID for next check
        prevPartyIdRef.current = currentPartyId;
    }, [character?.parties?.activePartyId, activePage]);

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
                    className={`main-content ${styles.mainContentArea}`}
                    sx={{ 
                        marginRight: { 
                            xs: isSmallMobile && isSidebarCollapsed ? '0' : '60px', 
                            sm: '80px', 
                            md: '100px' 
                        }, // Responsive margin based on sidebar state
                        marginLeft: {
                            xs: '0',
                            sm: '0',
                            md: '0'
                        }, // No left margin needed
                        transition: 'all 0.3s ease', // Smooth transition when sidebar collapses
                    }}>
                    {activePage !== "party" && (
                        <CharacterNameBar 
                            character={character} 
                            handleChange={handleChange} 
                            isCreatingNewCharacter={isCreatingNewCharacter}
                        />
                    )}
                    {activePage === "character" && (
                        <Suspense fallback={<LazyLoadFallback />}>
                            <SubPageCharacter
                                character={character}
                                finalStats={finalStats}
                                handleChange={handleChange}
                                setCharacter={setCharacter}
                                handleWordChange={handleWordChange} 
                            />
                        </Suspense>
                    )}
                    {activePage === "inventory" && (
                        <Suspense fallback={<LazyLoadFallback />}>
                            <SubPageInventory
                                character={character}
                                setCharacter={setCharacter}
                            />
                        </Suspense>
                    )}
                    {activePage === "notes" && (
                        <Suspense fallback={<LazyLoadFallback />}>
                            <SubPageNotes
                                character={character}
                                setCharacter={setCharacter}
                            />
                        </Suspense>
                    )}
                    {activePage === "combat" && (
                        <Suspense fallback={<LazyLoadFallback />}>
                            <SubPageCombat
                                character={character}
                                finalStats={finalStats}
                                setCharacter={setCharacter}
                            />
                        </Suspense>
                    )}
                    {activePage === "time" && (
                        <Suspense fallback={<LazyLoadFallback />}>
                            <SubPageTime
                                character={character}
                                setCharacter={setCharacter}
                            />
                        </Suspense>
                    )}
                    {activePage === "party" && (
                        <Suspense fallback={<LazyLoadFallback />}>
                            <PartyPage />
                        </Suspense>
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
                
                {/* Test button for token expiration - only in development mode */}
                {/* {process.env.NODE_ENV === 'development' && (
                    <Box 
                        sx={{
                            position: 'fixed',
                            bottom: '20px',
                            left: '20px',
                            zIndex: 1000
                        }}
                    >
                        <Button 
                            variant="contained"
                            color="warning"
                            size="small"
                            onClick={() => {
                                // Force token expiration for testing
                                const expired = forceTokenExpiration();
                                if (expired) {
                                    // Try to save right after expiring the token
                                    console.log("Simulating save after token expiration");
                                    saveCharacter()
                                        .then(() => {
                                            console.log("Save completed after token refresh");
                                        })
                                        .catch(err => {
                                            console.error("Save failed after token expiration test:", err);
                                        });
                                }
                            }}
                        >
                            Test Token Expiration
                        </Button>
                    </Box>
                )} */}
            </div>
        </div>
    );
};

export default CharacterPage;