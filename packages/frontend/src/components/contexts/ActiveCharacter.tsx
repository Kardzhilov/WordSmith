import React, { createContext, useState, ReactNode, useContext, useEffect, useLayoutEffect, useRef, useCallback } from 'react';

import { Character } from '../../types/Character';
import { NativeAuthContext } from './NativeAuthContext';
import { apiRequest, ApiError } from '../../services/apiClient';
import logger from '../../utils/logger';
import { JUST_LOADED_RESET_DELAY_MS, SAVE_TIMEOUT_MS, FILE_CREATION_LOCK_WAIT_MS, AUTO_SAVE_DEBOUNCE_MS, NEW_CHARACTER_SAVE_DEBOUNCE_MS } from '../../config/constants';
import { CURRENT_SCHEMA_VERSION } from '../../logic/characterMigration';
import { normalizeCharacter } from '../../logic/utils/characterNormalization';
import { ConnectivityContext } from '../../contexts/ConnectivityContext';
import { setCachedCharacter, getCachedCharacter, getAllCachedCharacters, addToSyncQueue } from '../../services/offlineDatabase';

const defaultCharacter: Character = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    id: '',
    name: '',
    species: '',
    level: 1,
    xp: 0,
    growth: 0,
    growthGain: 0,
    age: 20,
    currentHealth: 1,
    maxHealth: 1,
    defense: 0,
    regenerationRate: 0,
    currentStamina: 1,
    maxStamina: 1,
    speed: 1,
    shield: false,
    words: ["","",""],
    wordsNum: 3,
    favAbility: false,
    interjections: 0,
    inventory: [],
    creatures: [],
    notes: {
        appearance: '',
        backstory: '',
        other: ''
    },
    modifiers: {
        maxHealth: 0,
        defense: 0,
        regenerationRate: 0,
        maxStamina: 0,
        speed: 0,
        wordsNum: 0,
        levelStats: {
            growth: { amount: 0 },
            growthGainedAsBonus: { amount: 0 },
            growthGain: { amount: 0 },
            health: { cost: 0, amount: 0 },
            stamina: { cost: 0, amount: 0 },
            regeneration: { cost: 0, amount: 0 },
            speed: { cost: 0, amount: 0 },
            defense: { cost: 0, amount: 0 }
        }
    },
    proficientWeapons: [],
    vitalityChecks: [],
    parties: {
        joinedParties: [],
        activePartyId: undefined
    }
};

// eslint-disable-next-line react-refresh/only-export-components
export const ActiveCharacterContext = createContext<{
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
    selectedFileId: string;
    setSelectedFileId: React.Dispatch<React.SetStateAction<string>>;
    setCharacterToDefault: () => void;
    finishCreatingCharacter: () => void;
    isLoading: boolean;
    isCreatingNewCharacter: boolean;
    setIsCreatingNewCharacter: React.Dispatch<React.SetStateAction<boolean>>;
    saveCharacter: (overrideCharacter?: Character) => Promise<void>;
    isSaving: boolean;
    saveConflict: boolean;
    clearSaveConflict: () => void;
}>({
    character: defaultCharacter,
    setCharacter: () => {},
    selectedFileId: '',
    setSelectedFileId: () => {},
    setCharacterToDefault: () => {},
    finishCreatingCharacter: () => {},
    isLoading: false,
    isCreatingNewCharacter: false,
    setIsCreatingNewCharacter: () => {},
    saveCharacter: async () => {},
    isSaving: false,
    saveConflict: false,
    clearSaveConflict: () => {},
});

export const ActiveCharacterProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [character, setCharacter] = useState<Character>(defaultCharacter);
    const [selectedFileId, setSelectedFileId] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isCreatingNewCharacter, setIsCreatingNewCharacter] = useState<boolean>(false);
    const [isSaving, setIsSaving] = useState<boolean>(false);
    const [saveConflict, setSaveConflict] = useState<boolean>(false);
    const clearSaveConflict = useCallback(() => setSaveConflict(false), []);
    const { user: nativeUser } = useContext(NativeAuthContext);
    const { isOnline } = useContext(ConnectivityContext);
    const characterDebounceRef = useRef<NodeJS.Timeout | null>(null);
    const wasJustLoadedRef = useRef<boolean>(false);
    const isCreatingFileRef = useRef<boolean>(false);
    const isSavingRef = useRef<boolean>(false);
    const pendingSaveRef = useRef<boolean>(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const saveCharacterRef = useRef<any>(null);
    const wasJustSavedRef = useRef<boolean>(false);
    const skipNextAutoLoadRef = useRef<boolean>(false);

    const setCharacterToDefault = () => {
        logger.debug("Setting character to default and enabling creation mode");
        setIsCreatingNewCharacter(true);
        const freshDefaultCharacter = JSON.parse(JSON.stringify(defaultCharacter));
        setCharacter(freshDefaultCharacter);
        setSelectedFileId('');
    };
    
    const finishCreatingCharacter = useCallback(() => {
        logger.debug("Finishing character creation:", character.name, "the", character.species);
        skipNextAutoLoadRef.current = true;
        setIsCreatingNewCharacter(false);
    }, [character.name, character.species]);
    
    const resetCharacter = () => {
        const freshDefaultCharacter = JSON.parse(JSON.stringify(defaultCharacter));
        setCharacter(freshDefaultCharacter);
        setSelectedFileId('');
    };

    const safeSetCharacter = (newCharacterData: Character | ((prev: Character) => Character)) => {
        if (!newCharacterData) {
            logger.warn("Attempted to set character with null or undefined data");
            return;
        }
        
        try {
            if (typeof newCharacterData === 'function') {
                setCharacter(prevChar => {
                    const updatedChar = newCharacterData(prevChar);
                    return updatedChar;
                });
                return;
            }
            
            if (isCreatingNewCharacter) {
                setCharacter(newCharacterData);
                return;
            }
            
            const safeCharacter = normalizeCharacter(newCharacterData, defaultCharacter, character);
            setCharacter(safeCharacter);
        } catch (error) {
            logger.error("Error setting character safely:", error);
        }
    };

    // Load character when signed in
    useEffect(() => {
        if (!nativeUser) {
            resetCharacter();
            return;
        }

        if (isCreatingNewCharacter) return;
        if (skipNextAutoLoadRef.current) { skipNextAutoLoadRef.current = false; return; }
        if (isCreatingFileRef.current || isLoading) return;
        if (selectedFileId !== '') return;

        setIsLoading(true);

        if (!isOnline) {
            // Offline — load from IndexedDB cache
            getAllCachedCharacters().then(cached => {
                if (cached.length > 0) {
                    const first = cached[0];
                    setSelectedFileId(first.fileId);
                    wasJustLoadedRef.current = true;
                    safeSetCharacter(first.data);
                    setTimeout(() => { wasJustLoadedRef.current = false; }, JUST_LOADED_RESET_DELAY_MS);
                }
            }).catch(err => logger.error('Failed to load from IDB:', err))
              .finally(() => setIsLoading(false));
            return;
        }

        apiRequest<Character[]>('/characters')
            .then(chars => {
                if (!chars || chars.length === 0) {
                    setIsLoading(false);
                    setCharacterToDefault();
                    return;
                }
                const first = chars[0];
                const charId = first.id || '';
                setSelectedFileId(charId);
                wasJustLoadedRef.current = true;
                safeSetCharacter(first);
                setIsLoading(false);
                setCachedCharacter(charId, first.name || 'unnamed', first, false).catch(() => {});
                setTimeout(() => { wasJustLoadedRef.current = false; }, JUST_LOADED_RESET_DELAY_MS);
            })
            .catch(err => {
                logger.error('Failed to load characters from API:', err);
                getAllCachedCharacters().then(cached => {
                    if (cached.length > 0) {
                        const first = cached[0];
                        setSelectedFileId(first.fileId);
                        wasJustLoadedRef.current = true;
                        safeSetCharacter(first.data);
                        setTimeout(() => { wasJustLoadedRef.current = false; }, JUST_LOADED_RESET_DELAY_MS);
                    }
                }).catch(() => {}).finally(() => setIsLoading(false));
            });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [nativeUser, selectedFileId, isLoading, isCreatingNewCharacter, isOnline]);

    // Save character function
    const saveCharacter = useCallback(async (overrideCharacter?: Character) => {
        const charToUse = overrideCharacter ?? character;

        if (!charToUse.species || charToUse.species === '') {
            logger.debug("Skipping save: character species not set yet");
            return;
        }

        if (isSavingRef.current) {
            logger.debug("Already saving, scheduling retry after current save");
            pendingSaveRef.current = true;
            return;
        }

        const saveTimeout = setTimeout(() => {
            logger.debug("Save operation timed out, resetting save state");
            isSavingRef.current = false;
            setIsSaving(false);
            isCreatingFileRef.current = false;
        }, SAVE_TIMEOUT_MS);

        isSavingRef.current = true;
        setIsSaving(true);
        try {
            const characterToSave = JSON.parse(JSON.stringify(charToUse));
            if (charToUse.id) characterToSave.id = charToUse.id;

            if (!isOnline) {
                // Offline — save to IndexedDB + sync queue
                if (selectedFileId && selectedFileId !== '-1') {
                    logger.debug('Offline — saving character to IndexedDB:', selectedFileId);
                    const existingEntry = await getCachedCharacter(selectedFileId);
                    await setCachedCharacter(selectedFileId, characterToSave.name || 'unnamed_character', characterToSave, true);
                    await addToSyncQueue({
                        type: 'update',
                        store: 'characters',
                        fileId: selectedFileId,
                        data: characterToSave,
                        timestamp: new Date().toISOString(),
                        baseTimestamp: existingEntry?.lastModified ?? new Date().toISOString(),
                    });
                } else {
                    logger.debug('Offline — cannot create new character, skipping save');
                }
                return;
            }

            if (selectedFileId && selectedFileId !== '-1') {
                const updated = await apiRequest<Character>(`/characters/${selectedFileId}`, {
                    method: 'PUT',
                    body: characterToSave,
                });
                if (updated.updatedAt) {
                    wasJustSavedRef.current = true;
                    setCharacter(prev => ({ ...prev, updatedAt: updated.updatedAt }));
                }
                await setCachedCharacter(selectedFileId, updated.name || 'unnamed', updated, false).catch(() => {});
            } else {
                if (isCreatingFileRef.current) {
                    await new Promise(resolve => setTimeout(resolve, FILE_CREATION_LOCK_WAIT_MS));
                    if (selectedFileId && selectedFileId !== '-1') {
                        await apiRequest<Character>(`/characters/${selectedFileId}`, { method: 'PUT', body: characterToSave });
                        return;
                    }
                }
                isCreatingFileRef.current = true;
                setSelectedFileId('-1');
                try {
                    const created = await apiRequest<Character>('/characters', { method: 'POST', body: characterToSave });
                    const newId = (created as Character & { id: string }).id;
                    setSelectedFileId(newId);
                    setCharacter(prev => ({ ...prev, id: newId }));
                    if (isCreatingNewCharacter) finishCreatingCharacter();
                    await setCachedCharacter(newId, created.name || 'unnamed', created, false).catch(() => {});
                } finally {
                    isCreatingFileRef.current = false;
                }
            }
        } catch (error) {
            logger.error("Error saving character:", error);
            if (error instanceof ApiError && error.status === 409) {
                setSaveConflict(true);
                pendingSaveRef.current = false;
                return;
            }
            throw error;
        } finally {
            clearTimeout(saveTimeout);
            isSavingRef.current = false;
            setIsSaving(false);
            if (pendingSaveRef.current) {
                pendingSaveRef.current = false;
                setTimeout(() => saveCharacterRef.current?.(), 0);
            }
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [character, selectedFileId, isCreatingNewCharacter, isOnline, nativeUser, setCharacter, finishCreatingCharacter]);

    useLayoutEffect(() => {
        saveCharacterRef.current = saveCharacter;
    });

    // Global debounced save for any character changes
    useEffect(() => {
        if (!nativeUser) return;

        if (wasJustLoadedRef.current) return;

        if (wasJustSavedRef.current) {
            wasJustSavedRef.current = false;
            return;
        }

        if (characterDebounceRef.current) {
            clearTimeout(characterDebounceRef.current);
        }

        const debounceTime = character.id ? AUTO_SAVE_DEBOUNCE_MS : NEW_CHARACTER_SAVE_DEBOUNCE_MS;

        characterDebounceRef.current = setTimeout(() => {
            if (isCreatingNewCharacter && (!character.species || !character.name)) {
                return;
            }
            
            if (!character.id && (!character.species || !character.name)) {
                return;
            }

            if (character.species && character.species.length > 0 && character.name && character.name.length > 0) {
                logger.debug(`Debounced save triggered for character: ${character.name}`);
                saveCharacter();
            }
        }, debounceTime);

        return () => {
            if (characterDebounceRef.current) {
                clearTimeout(characterDebounceRef.current);
            }
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [JSON.stringify(character), isCreatingNewCharacter, saveCharacter]);

    return (
        <ActiveCharacterContext.Provider value={{ 
            character, 
            setCharacter: safeSetCharacter, 
            selectedFileId, 
            setSelectedFileId, 
            setCharacterToDefault,
            finishCreatingCharacter,
            isLoading,
            isCreatingNewCharacter,
            setIsCreatingNewCharacter,
            saveCharacter,
            isSaving,
            saveConflict,
            clearSaveConflict,
        }}>
            {children}
        </ActiveCharacterContext.Provider>
    );
};
