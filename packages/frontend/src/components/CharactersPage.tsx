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

const SubPageCharacter = lazy(() => import('./CharacterComponents/SubPageCharacter'));
const SubPageInventory = lazy(() => import('./CharacterComponents/SubPageInventory'));
const SubPageNotes = lazy(() => import('./CharacterComponents/SubPageNotes'));
const SubPageCombat = lazy(() => import('./CharacterComponents/SubPageCombat'));
const PartyPage = lazy(() => import('./PartyPage'));
const SubPageSkills = lazy(() => import('./CharacterComponents/SubPageSkills'));

import { processXpGain } from '../services/characterService';
import { recordXpLevelUp } from '../services/levelEvents';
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

const numericProps = ['level', 'xp', 'growth', 'growthGain', 'currentHealth', 'maxHealth',
                       'defense', 'regenerationRate', 'currentStamina', 'maxStamina', 'speed'] as const;

type NumericPropKey = typeof numericProps[number];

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

    const prevPartyIdRef = useRef<string | undefined>(undefined);

    const prevCharIdRef = useRef<string | undefined>(character.id || undefined);

    const [uiWords, setUiWords] = useState<string[]>(["", "", ""]);

    useEffect(() => {
        if (character.words && Array.isArray(character.words)) {
            setUiWords([...character.words]);
        }
    }, [character.words]);

    useEffect(() => {
        const initializedCharacter = { ...character };
        let needsUpdate = false;

        if (!initializedCharacter.words) {
            initializedCharacter.words = ["", "", ""];
            initializedCharacter.wordsNum = 3;
            needsUpdate = true;
        }

        if (initializedCharacter.species === undefined) {
            initializedCharacter.species = "";
            needsUpdate = true;
        }

        numericProps.forEach(prop => {
            if (initializedCharacter[prop] === undefined) {
                initializedCharacter[prop] = 0;
                needsUpdate = true;
            }
        });

        if (needsUpdate) {
            setCharacter(initializedCharacter);
        }
    }, [character, setCharacter]);

    useEffect(() => {
        if (character.inventory) {
            const updatedCharacter = updateCharacterShieldStatus(
                updateProficientWeapons(character)
            );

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

            const speciesStats = (speciesData as SpeciesStatsData)[value];
            if (!speciesStats) {
                logger.error(`No stats found for species: ${value}`);
                return;
            }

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
            setCharacter({
                ...character,
                name: value
            });
            return;
        }

        setCharacter(prevCharacter => {
            const updatedCharacter = { ...prevCharacter };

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

            if (numericProps.includes(name as NumericPropKey)) {
                (updatedCharacter as Record<string, unknown>)[name] = value === '' ? 0 : parseInt(value) || 0;
            } else {
                (updatedCharacter as Record<string, unknown>)[name] = value || '';
            }

            if (name === "xp") {
                return processXpGain(updatedCharacter);
            }

            return updatedCharacter;
        });

        // Record an XP level-up event when the user-driven xp change actually
        // bumped the level. Done outside the setter so StrictMode's double-
        // invocation of the updater does not post the event twice.
        if (name === "xp") {
            const tentative = { ...character, xp: value === '' ? 0 : parseInt(value) || 0 };
            const after = processXpGain(tentative);
            if (character.level !== after.level) {
                void recordXpLevelUp(character, after).catch((err: unknown) => {
                    logger.error('Failed to record XP level-up event:', err);
                });
            }
        }
    };

    const handleWordChange = (index: number, value: string) => {
        const newUiWords = [...uiWords];
        newUiWords[index] = value;

        setUiWords(newUiWords);

        const currentCharacterWords = [...(character.words || ["", "", ""])];
        currentCharacterWords[index] = value;

        const updatedCharacter = {
            ...character,
            words: currentCharacterWords
        };

        setCharacter(updatedCharacter);
    };

    const finalStats = calculateFinalStats(character);

    const handleCloseSnackbar = () => {
        setSaveMessage(null);
    };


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

    useEffect(() => {
        if (subpage === "party") {
            setActivePage("party");
        }
    }, [subpage]);

    useEffect(() => {
        if (prevCharIdRef.current && character.id && prevCharIdRef.current !== character.id) {
            setActivePage("character");
        }
        prevCharIdRef.current = character.id || undefined;
    }, [character.id]);

    useEffect(() => {
        logger.debug("isCreatingNewCharacter changed:", isCreatingNewCharacter);

        if (isCreatingNewCharacter && activePage !== "character") {
            setActivePage("character");
        }
    }, [isCreatingNewCharacter, activePage]);

    useEffect(() => {
        if (isCreatingNewCharacter && character.name && character.species) {
            logger.debug("Character has name and species, turning off creation mode");
            const timer = setTimeout(() => {
                logger.debug("Turning off creation mode");
                finishCreatingCharacter(); // Use our custom function instead of direct state update
            }, 1000);
            return () => clearTimeout(timer);
        }
    }, [isCreatingNewCharacter, character.name, character.species, finishCreatingCharacter]);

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

    useEffect(() => {
        if (activePage !== "party") {
            return;
        }

        const currentPartyId = character?.parties?.activePartyId;

        if (prevPartyIdRef.current && !currentPartyId) {
            logger.debug('Party was removed, switching to character page');
            setActivePage("character");
        }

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


                {character && (
                    <PassTimeModal
                        open={isPassTimeModalOpen}
                        onClose={() => setIsPassTimeModalOpen(false)}
                        setCharacter={setCharacter}
                    />
                )}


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