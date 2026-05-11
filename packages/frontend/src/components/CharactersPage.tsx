import { useEffect, useState, useRef, useContext, lazy, Suspense, useMemo } from "react";
import { FaCog, FaUsers } from 'react-icons/fa';
import {
    GiKnapsack,
    GiScrollQuill,
    GiBarbute,
    GiCrossedSwords,
    GiInspiration,
} from 'react-icons/gi';
import ScrollNav from './CharacterComponents/ScrollNav';
import type { ScrollNavItem } from './CharacterComponents/ScrollNav';
import CharacterSettingsPanel from './CharacterComponents/CharacterSettingsPanel';
import CharacterNameBar from './CharacterComponents/CharacterNameBar.tsx';
import CharacterPortrait from './CharacterComponents/CharacterPortrait';
import LazyLoadFallback from './common/LazyLoadFallback';
import PassTimeModal from './CharacterComponents/PassTimeModal.tsx';

// Lazy load subcomponents
const SubPageCharacter = lazy(() => import('./CharacterComponents/SubPageCharacter'));
const SubPageInventory = lazy(() => import('./CharacterComponents/SubPageInventory'));
const SubPageNotes = lazy(() => import('./CharacterComponents/SubPageNotes'));
const SubPageCombat = lazy(() => import('./CharacterComponents/SubPageCombat'));
const PartyPage = lazy(() => import('./PartyPage'));
const SubPageSkills = lazy(() => import('./CharacterComponents/SubPageSkills'));

import { processXpGain } from '../services/characterService';
import { SpeciesStatsData } from '../types/speciesType';
import speciesData from '../data/speciesStartStats.json';
import { calculateFinalStats, updateCharacterShieldStatus, updateProficientWeapons } from '../utils/characterStatsUtils';

import { ActiveCharacterContext } from './contexts/ActiveCharacter.tsx';
import { UserPreferencesContext } from './contexts/UserPreferencesContext';
import styles from './CharactersPage.module.css';

import {
    Box,
    Alert,
    Snackbar,
    CircularProgress,
    Button
} from "@mui/material";
import logger from '../utils/logger';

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
        isSaving, 
        isCreatingNewCharacter, 
        finishCreatingCharacter,
        saveConflict,
        clearSaveConflict,
    } = useContext(ActiveCharacterContext);
    const [saveMessage, setSaveMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);
    
    const [activePage, setActivePage] = useState<
        "character" | "inventory" | "notes" | "combat" | "party" | "skills"
    >(subpage === "party" ? "party" : "character");

    const { preferences } = useContext(UserPreferencesContext);

    // Track previous party ID to detect changes
    const prevPartyIdRef = useRef<string | undefined>(undefined);

    // Track previous character ID to reset page on character switch
    const prevCharIdRef = useRef<string | undefined>(character.id || undefined);

    // Add an extra state to track UI words separately from Character words
    const [uiWords, setUiWords] = useState<string[]>(["", "", ""]);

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

    // Update equipment status when inventory changes
    useEffect(() => {
        if (character.inventory) {
            const updatedCharacter = updateCharacterShieldStatus(
                updateProficientWeapons(character)
            );
            
            // Only update if something actually changed
            if (updatedCharacter.shield !== character.shield || 
                JSON.stringify(updatedCharacter.proficientWeapons) !== JSON.stringify(character.proficientWeapons)) {
                setCharacter(updatedCharacter);
            }
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Intentionally runs only when inventory changes; adding full character would trigger on every character update
    }, [character.inventory, setCharacter]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        
        logger.debug(`handleChange: ${name} = ${value}`);
        
        if (name === "species" && value) {
            logger.debug(`Handling species selection: ${value}`);
            
            // Get species stats
            const speciesStats = (speciesData as SpeciesStatsData)[value];
            if (!speciesStats) {
                logger.error(`No stats found for species: ${value}`);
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
            
            logger.debug("Directly setting character with species:", updatedCharacter);
            setCharacter(updatedCharacter);
            return;
        }
        
        if (name === "name") {
            logger.debug(`Setting name to: ${value}`);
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
                (updatedCharacter as Record<string, unknown>)[name] = value === '' ? 0 : parseInt(value) || 0;
            } else {
                // Handle string values (use empty string if undefined)
                (updatedCharacter as Record<string, unknown>)[name] = value || '';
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

    // Calculate the final stats with proper null/undefined handling and armor/shield effects
    const finalStats = calculateFinalStats(character);
    
    const handleCloseSnackbar = () => {
        setSaveMessage(null);
    };

    /** Navigation items for the ScrollNav table of contents. */
    const NAV_ITEMS: ScrollNavItem[] = useMemo(() => [
        { key: 'character', Icon: GiBarbute, label: 'Character' },
        { key: 'inventory', Icon: GiKnapsack, label: 'Inventory' },
        { key: 'notes', Icon: GiScrollQuill, label: 'Notes' },
        { key: 'combat', Icon: GiCrossedSwords, label: 'Combat' },
        { key: 'skills', Icon: GiInspiration, label: 'Skills' },
        { key: 'party', Icon: FaUsers, label: 'Party' },
        { key: 'settings', Icon: FaCog, label: 'Settings' },
    ], []);

    const handleNavSelect = (key: string) => {
        if (key !== 'settings') {
            setActivePage(key as typeof activePage);
        }
    };

    // Effect to set active page based on subpage prop
    useEffect(() => {
        if (subpage === "party") {
            setActivePage("party");
        }
    }, [subpage]);

    // Reset to main character page when switching characters
    useEffect(() => {
        if (prevCharIdRef.current && character.id && prevCharIdRef.current !== character.id) {
            setActivePage("character");
        }
        prevCharIdRef.current = character.id || undefined;
    }, [character.id]);

    // Add effect to track isCreatingNewCharacter changes
    useEffect(() => {
        logger.debug("isCreatingNewCharacter changed:", isCreatingNewCharacter);
        
        // If we're in creation mode, make sure the active page is 'character'
        if (isCreatingNewCharacter && activePage !== "character") {
            setActivePage("character");
        }
    }, [isCreatingNewCharacter, activePage]);

    // Effect to turn off isCreatingNewCharacter once character has name and species
    useEffect(() => {
        if (isCreatingNewCharacter && character.name && character.species) {
            logger.debug("Character has name and species, turning off creation mode");
            // Only turn off creation mode after a slight delay to ensure we're done with initial setup
            const timer = setTimeout(() => {
                logger.debug("Turning off creation mode");
                finishCreatingCharacter(); // Use our custom function instead of direct state update
            }, 1000);
            return () => clearTimeout(timer);
        }
    }, [isCreatingNewCharacter, character.name, character.species, finishCreatingCharacter]);

    // Effect to track character changes during creation
    useEffect(() => {
        if (isCreatingNewCharacter) {
            logger.debug("Character state during creation:", {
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
            logger.debug('Party was removed, switching to character page');
            setActivePage("character");
        }
        
        // Update previous party ID for next check
        prevPartyIdRef.current = currentPartyId;
    }, [character?.parties?.activePartyId, activePage]);

    const [isPassTimeModalOpen, setIsPassTimeModalOpen] = useState(false);

    return (
        <div className={styles.charactersPageWrapper}>
            <div className={styles.content}>
                <ScrollNav
                    items={NAV_ITEMS}
                    activeItem={activePage}
                    onItemSelect={handleNavSelect}
                    variant={preferences.menuStyle}
                    settingsContent={
                        <CharacterSettingsPanel
                            character={character}
                            setCharacter={setCharacter}
                        />
                    }
                />
                <Box className={`main-content ${styles.mainContentArea}`}>
                    {activePage !== "party" && (
                        <div className={styles.characterHeader}>
                            {preferences.showPortrait && (
                                <CharacterPortrait
                                    character={character}
                                    setCharacter={setCharacter}
                                />
                            )}
                            <CharacterNameBar 
                                character={character} 
                                handleChange={handleChange} 
                                isCreatingNewCharacter={isCreatingNewCharacter}
                            />
                        </div>
                    )}
                    {activePage === "character" && (
                        <Suspense fallback={<LazyLoadFallback />}>
                            <SubPageCharacter
                                character={character}
                                finalStats={finalStats}
                                handleChange={handleChange}
                                setCharacter={setCharacter}
                                handleWordChange={handleWordChange}
                                onOpenPassTimeModal={() => setIsPassTimeModalOpen(true)}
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
                    {activePage === "party" && (
                        <Suspense fallback={<LazyLoadFallback />}>
                            <PartyPage />
                        </Suspense>
                    )}
                    {activePage === "skills" && (
                        <Suspense fallback={<LazyLoadFallback />}>
                            <SubPageSkills />
                        </Suspense>
                    )}
                </Box>
                
                {/* Pass Time Modal */}
                {character && (
                    <PassTimeModal 
                        open={isPassTimeModalOpen}
                        onClose={() => setIsPassTimeModalOpen(false)}
                        setCharacter={setCharacter}
                    />
                )}
                
                {/* Conflict warning — another session saved a newer version */}
                {saveConflict && (
                    <Box
                        role="alert"
                        sx={{
                            position: 'fixed',
                            top: '80px',
                            left: '50%',
                            transform: 'translateX(-50%)',
                            bgcolor: 'warning.main',
                            color: 'warning.contrastText',
                            px: 3, py: 1.5,
                            borderRadius: 2,
                            boxShadow: 4,
                            zIndex: 1200,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 2,
                        }}
                    >
                        <span>Another session saved a newer version. Reload to avoid overwriting changes.</span>
                        <Button size="small" variant="outlined" sx={{ color: 'inherit', borderColor: 'inherit' }} onClick={clearSaveConflict}>Dismiss</Button>
                    </Box>
                )}

                {/* Small saving indicator (only visible when saving) */}
                <Box 
                    role="status"
                    aria-live="polite"
                    sx={{
                        position: 'fixed',
                        bottom: '20px',
                        right: '20px',
                        display: isSaving ? 'flex' : 'none',
                        alignItems: 'center',
                        backgroundColor: 'var(--ws-bg-elevated)',
                        color: 'var(--ws-text-primary)',
                        border: '1px solid var(--ws-border-default)',
                        padding: '8px 16px',
                        borderRadius: '20px',
                        boxShadow: '0 2px 10px var(--ws-shadow-medium)',
                        zIndex: 1000
                    }}
                >
                    {isSaving && (
                        <>
                            <CircularProgress size={20} sx={{ color: 'var(--ws-text-primary)', marginRight: '10px' }} aria-hidden="true" />
                            <span>Saving...</span>
                        </>
                    )}
                </Box>
                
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
                                    logger.debug("Simulating save after token expiration");
                                    saveCharacter()
                                        .then(() => {
                                            logger.debug("Save completed after token refresh");
                                        })
                                        .catch(err => {
                                            logger.error("Save failed after token expiration test:", err);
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