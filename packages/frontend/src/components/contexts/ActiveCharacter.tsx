import React, { createContext, useState, ReactNode, useContext, useEffect, useLayoutEffect, useRef, useCallback } from 'react';

import { Character } from '../../types/Character';
import { AuthContext } from './AuthContextProvider';
import { NativeAuthContext } from './NativeAuthContext';
import { fetchFiles, handleFileSelect, updateFileInFolder, createFileInFolder, ensureMainFolderExists, updateSharedStats } from '../../logic/utils';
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
    age: 20, // Default starting age
    currentHealth: 1,
    maxHealth: 1,
    defense: 0,
    regenerationRate: 0,
    currentStamina: 1,
    maxStamina: 1,
    speed: 1,
    shield: false, // Default no shield equipped
    words: ["","",""],
    wordsNum: 3,
    favAbility: false,
    interjections: 0,
    inventory: [],
    creatures: [], // Default empty creatures array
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
    /** Set when a 409 Conflict is returned — another session saved a newer version */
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
    const {isSignedIn, isGapiReady} = useContext(AuthContext);
    const [isCreatingNewCharacter, setIsCreatingNewCharacter] = useState<boolean>(false);
    const [isSaving, setIsSaving] = useState<boolean>(false);
    const [saveConflict, setSaveConflict] = useState<boolean>(false);
    const clearSaveConflict = useCallback(() => setSaveConflict(false), []);
    const { user: nativeUser } = useContext(NativeAuthContext);
    const { isOnline } = useContext(ConnectivityContext);
    const characterDebounceRef = useRef<NodeJS.Timeout | null>(null);
    // Flag to track if character was just loaded
    const wasJustLoadedRef = useRef<boolean>(false);
    // Add a new ref at the top of the component where other refs are defined
    const isCreatingFileRef = useRef<boolean>(false);
    // Ref mirror of isSaving so callbacks always read the live value (avoids stale closure)
    const isSavingRef = useRef<boolean>(false);
    // If a save is skipped because one is in-flight, retry after it completes
    const pendingSaveRef = useRef<boolean>(false);
    // Stable ref to the latest saveCharacter — ensures pending retry uses fresh updatedAt
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const saveCharacterRef = useRef<any>(null);
    // Skip debounce for state updates that merely reflect a server-confirmed save
    const wasJustSavedRef = useRef<boolean>(false);
    // Add a new ref to store the WordSmith folder ID
    const wordsmithFolderIdRef = useRef<string | null>(null);
    // Add a flag to skip auto-loading after character creation
    const skipNextAutoLoadRef = useRef<boolean>(false);

    // Used when explicitly creating a new character from the UI
    const setCharacterToDefault = () => {
        logger.debug("Setting character to default and enabling creation mode");
        // Set flag to prevent auto-loading FIRST (before setting the character)
        setIsCreatingNewCharacter(true);
        
        // Create a fresh copy of defaultCharacter to avoid reference issues
        const freshDefaultCharacter = JSON.parse(JSON.stringify(defaultCharacter));
        
        // Reset character to defaults
        setCharacter(freshDefaultCharacter);
        setSelectedFileId('');
    };
    
    // Custom function to safely turn off creation mode without triggering auto-load
    const finishCreatingCharacter = useCallback(() => {
        logger.debug("🎉 SUCCESSFULLY CREATED CHARACTER:", character.name, "the", character.species);
        logger.debug("Finishing character creation - preventing auto-load");
        skipNextAutoLoadRef.current = true; // Set flag to skip next auto-load
        setIsCreatingNewCharacter(false);
    }, [character.name, character.species, setIsCreatingNewCharacter]);
    
    // Used for login reset, doesn't prevent auto-loading
    const resetCharacter = () => {
        // Create a fresh copy of defaultCharacter to avoid reference issues
        const freshDefaultCharacter = JSON.parse(JSON.stringify(defaultCharacter));
        setCharacter(freshDefaultCharacter);
        setSelectedFileId('');
        // Don't set isCreatingNewCharacter to true here
    };

    // Function to safely set character data
    const safeSetCharacter = (newCharacterData: Character | ((prev: Character) => Character)) => {
        if (!newCharacterData) {
            logger.warn("Attempted to set character with null or undefined data");
            return;
        }
        
        try {
            // Log original data for debugging
            logger.debug("Setting character data:", typeof newCharacterData === 'function' ? 'Function update' : JSON.stringify(newCharacterData));
            
            // If it's a function update, apply it directly to current state
            if (typeof newCharacterData === 'function') {
                logger.debug("Function update detected");
                setCharacter(prevChar => {
                    const updatedChar = newCharacterData(prevChar);
                    logger.debug("Character after function update:", updatedChar);
                    return updatedChar;
                });
                return;
            }
            
            // For direct updates during character creation, just set the object directly
            if (isCreatingNewCharacter) {
                logger.debug("Direct update during character creation - setting directly");
                setCharacter(newCharacterData); // Use the object directly without merging
                return;
            }
            
            // For normal/full updates, delegate to pure normalization logic
            const safeCharacter = normalizeCharacter(newCharacterData, defaultCharacter, character);
            
            // Log party information after character load
            if (safeCharacter.parties && safeCharacter.parties.activePartyId) {
                logger.debug(`Character has active party: ${safeCharacter.parties.activePartyId}`);
            }
            
            // Log final character state before updating
            logger.debug("Final character state:", safeCharacter);
            
            setCharacter(safeCharacter);
        } catch (error) {
            logger.error("Error setting character safely:", error);
        }
    };

    // Load character when signed in
    useEffect(() => {
        // === NATIVE API PATH ===
        if (nativeUser && !isSignedIn) {
            if (isCreatingNewCharacter) return;
            if (skipNextAutoLoadRef.current) { skipNextAutoLoadRef.current = false; return; }
            if (isCreatingFileRef.current || isLoading) return;
            if (selectedFileId !== '') return;

            setIsLoading(true);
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
            return;
        }

        // === GOOGLE / DRIVE PATH ===
        if (!isSignedIn) {
            logger.debug("Not signed in, resetting character");
            resetCharacter();
            return;
        }
        
        // Wait for Google API to be ready
        if (!isGapiReady) {
            logger.debug("Waiting for Google API to be ready...");
            return;
        }
        
        // Skip loading if we're already in character creation mode
        if (isCreatingNewCharacter) {
            logger.debug("Character creation mode active, skipping auto-load");
            return;
        }
        
        // Skip loading if the flag is set and reset the flag
        if (skipNextAutoLoadRef.current) {
            logger.debug("Skipping auto-load due to flag");
            skipNextAutoLoadRef.current = false;
            return;
        }
        
        if (isCreatingFileRef.current) {
            logger.debug("File creation in progress, skipping auto-load");
            return;
        }
        
        // Skip if we're already loading
        if (isLoading) {
            logger.debug("Already loading character, skipping");
            return;
        }

        if (selectedFileId === '') {
            // When offline, load from IndexedDB instead of Drive
            if (!isOnline) {
                logger.debug('Offline — loading character from IndexedDB cache');
                setIsLoading(true);
                getAllCachedCharacters().then(cached => {
                    if (cached.length > 0) {
                        const first = cached[0];
                        setSelectedFileId(first.fileId);
                        wasJustLoadedRef.current = true;
                        safeSetCharacter(first.data);
                        setTimeout(() => { wasJustLoadedRef.current = false; }, JUST_LOADED_RESET_DELAY_MS);
                    } else {
                        logger.debug('No cached characters available offline');
                    }
                }).catch(err => logger.error('Failed to load from IDB:', err))
                  .finally(() => setIsLoading(false));
                return;
            }

            // Wait for Google API to be ready before making Drive calls
            if (!isGapiReady) {
                logger.debug("Waiting for Google API to be ready before loading character...");
                return;
            }
            
            logger.debug("Attempting to load character from Google Drive...");
            setIsLoading(true);
            
            // No query needed - fetchFiles will look in the WordSmith folder by default
            fetchFiles().then(files => {
                logger.debug("Fetched files:", files);
                if (!files || files.length === 0) {
                    logger.debug("No character files found");
                    setIsLoading(false);
                    
                    // Add this fix: When no characters are found, create a new one automatically
                    if (!isCreatingNewCharacter && !skipNextAutoLoadRef.current) {
                        logger.debug("No characters found, creating a new character automatically");
                        setCharacterToDefault();
                    }
                    return;
                }
                
                // Filter out any userPreferences files that might be in the main directory
                const characterFiles = files.filter((file: { name: string; id: string }) => file.name !== 'userPreferences');
                
                if (characterFiles.length === 0) {
                    logger.debug("No character files found after filtering");
                    setIsLoading(false);
                    
                    // Same fix here for when filtered results are empty
                    if (!isCreatingNewCharacter && !skipNextAutoLoadRef.current) {
                        logger.debug("No character files after filtering, creating a new character automatically");
                        setCharacterToDefault();
                    }
                    return;
                }
                
                const file = characterFiles[0];
                logger.debug("Loading character from file:", file.name, file.id);
                setSelectedFileId(file.id);
                
                handleFileSelect(file.id, (loadedCharacter) => {
                    logger.debug("Character loaded from Google Drive:", loadedCharacter);
                    // Set flag to indicate character was just loaded - extend flag duration
                    wasJustLoadedRef.current = true;
                    safeSetCharacter(loadedCharacter);
                    setIsLoading(false);
                    
                    // Cache to IndexedDB for offline access
                    setCachedCharacter(file.id, file.name, loadedCharacter, false).catch(
                        err => logger.error('Failed to cache character to IDB:', err)
                    );
                    
                    // Reset the flag after a longer delay to ensure all component updates happen first
                    setTimeout(() => {
                        logger.debug("Resetting just-loaded flag");
                        wasJustLoadedRef.current = false;
                    }, JUST_LOADED_RESET_DELAY_MS);
                });
            }).catch(error => {
                logger.error("Error loading character:", error);
                // When offline, try loading from IndexedDB
                if (!navigator.onLine) {
                    logger.debug('Offline — attempting to load character from IndexedDB');
                    getAllCachedCharacters().then(cached => {
                        if (cached.length > 0) {
                            const first = cached[0];
                            setSelectedFileId(first.fileId);
                            wasJustLoadedRef.current = true;
                            safeSetCharacter(first.data);
                            setTimeout(() => { wasJustLoadedRef.current = false; }, JUST_LOADED_RESET_DELAY_MS);
                        }
                    }).catch(idbErr => logger.error('IDB fallback also failed:', idbErr))
                      .finally(() => setIsLoading(false));
                } else {
                    setIsLoading(false);
                }
            });
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- safeSetCharacter is a local validation wrapper using only stable setCharacter; intentionally runs based on auth/file state
    }, [isSignedIn, isGapiReady, selectedFileId, isLoading, isCreatingNewCharacter, nativeUser]);

    // Add a function to get the WordSmith folder ID
    const getWordsmithFolderId = useCallback(async (): Promise<string> => {
        // If we already have the folder ID cached, return it
        if (wordsmithFolderIdRef.current) {
            return wordsmithFolderIdRef.current;
        }
        
        // Otherwise, ensure the folder exists and cache its ID
        try {
            const folderId = await ensureMainFolderExists();
            wordsmithFolderIdRef.current = folderId;
            return folderId;
        } catch (error) {
            logger.error("Error getting WordSmith folder ID:", error);
            throw error;
        }
    }, []); // Empty array: wordsmithFolderIdRef is stable, ensureMainFolderExists is imported (stable)

    // Save character function
    const saveCharacter = useCallback(async (overrideCharacter?: Character) => {
        const charToUse = overrideCharacter ?? character;

        if (!charToUse.species || charToUse.species === '') {
            logger.debug("Skipping save: character species not set yet");
            return Promise.resolve();
        }

        if (isSavingRef.current) {
            logger.debug("Already saving, scheduling retry after current save");
            pendingSaveRef.current = true;
            return Promise.resolve();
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

            // === NATIVE API PATH ===
            if (nativeUser && !isSignedIn) {
                if (selectedFileId && selectedFileId !== '-1') {
                    const updated = await apiRequest<Character>(`/characters/${selectedFileId}`, {
                        method: 'PUT',
                        body: characterToSave,
                    });
                    // Sync server-confirmed updatedAt back to state so any pending retry
                    // uses the fresh timestamp and avoids a stale-version 409.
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
                            return Promise.resolve();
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
                return Promise.resolve();
            }

            // === DRIVE PATH ===
            const characterData = JSON.stringify(characterToSave);
            
            // Get the WordSmith folder ID (skip when offline and updating existing file — not needed for IDB)
            let wordsmithFolderId = '';
            if (isOnline) {
                wordsmithFolderId = await getWordsmithFolderId();
            }
            
            if (selectedFileId && selectedFileId !== '-1') {
                // When offline, save to IndexedDB + sync queue instead of Drive
                if (!isOnline) {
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
                    logger.debug('Character queued for sync when online');
                } else {
                    logger.debug("Updating existing file:", selectedFileId);
                    await updateFileInFolder(selectedFileId, characterToSave.name || "unnamed_character", characterData, wordsmithFolderId);
                    // Also update IDB cache (clean)
                    await setCachedCharacter(selectedFileId, characterToSave.name || 'unnamed_character', characterToSave, false).catch(
                        err => logger.error('Failed to update IDB cache after save:', err)
                    );
                    logger.debug("Character saved successfully!");
                }
            } else {
                // Creating new files requires Drive (online) — can't create a new character offline
                if (!isOnline) {
                    logger.debug('Offline — cannot create new character file, skipping save');
                    return Promise.resolve();
                }
                
                // Prevent duplicate file creation with lock
                if (isCreatingFileRef.current) {
                    logger.debug("File creation already in progress, waiting...");
                    // Wait a bit and then check if we now have a valid file ID
                    await new Promise(resolve => setTimeout(resolve, FILE_CREATION_LOCK_WAIT_MS));
                    
                    // After waiting, if we now have a valid file ID, use it instead of creating a new file
                    if (selectedFileId && selectedFileId !== '-1') {
                        logger.debug("File ID became available after waiting, updating instead of creating");
                        await updateFileInFolder(selectedFileId, characterToSave.name || "unnamed_character", characterData, wordsmithFolderId);
                        logger.debug("Character saved successfully!");
                        return Promise.resolve();
                    }
                }
                
                // Check if a file with the same name already exists in the WordSmith folder
                try {
                    if (characterToSave.name) {
                        const files = await fetchFiles(`name='${characterToSave.name}.txt' and '${wordsmithFolderId}' in parents and trashed=false`);
                        if (files && files.length > 0) {
                            logger.debug(`Found existing file with name "${characterToSave.name}" in WordSmith folder, updating instead of creating`);
                            const existingFileId = files[0].id;
                            setSelectedFileId(existingFileId);
                            await updateFileInFolder(existingFileId, characterToSave.name, characterData, wordsmithFolderId);
                            
                            // Update the character ID
                            setCharacter(prev => ({
                                ...prev,
                                id: existingFileId
                            }));
                            
                            logger.debug("Character updated successfully!");
                            return Promise.resolve();
                        }
                    }
                } catch (error) {
                    logger.warn("Error checking for existing files:", error);
                    // Continue with file creation even if check fails
                }
                
                logger.debug("Creating new file in WordSmith folder");
                isCreatingFileRef.current = true; // Set the file creation lock
                setSelectedFileId('-1'); // Temporary ID
                
                try {
                    const fileId = await createFileInFolder(
                        wordsmithFolderId, // Use WordSmith folder as the parent folder ID
                        characterToSave.name || "unnamed_character",
                        characterData
                    );
                    logger.debug("New file created with ID:", fileId);
                    
                    // Update the selectedFileId state
                    setSelectedFileId(fileId);
                    
                    // Update the character with the new ID
                    setCharacter(prev => {
                        const updatedCharacter = { ...prev, id: fileId };
                        logger.debug("Updated character with ID:", updatedCharacter);
                        return updatedCharacter;
                    });
                    
                    if (isCreatingNewCharacter) {
                        logger.debug("Finishing character creation after save");
                        finishCreatingCharacter(); // Use our custom function instead of direct state update
                    }
                } catch (error) {
                    logger.error("Error creating file:", error);
                    setSelectedFileId('');
                    throw error;
                } finally {
                    // Release the file creation lock
                    isCreatingFileRef.current = false;
                }
            }
            
            // Update shared stats if sharing is enabled (only when online)
            if (isOnline && charToUse.sharingInfo?.isSharing && charToUse.sharingInfo.shareFileId) {
                try {
                    await updateSharedStats(charToUse, charToUse.sharingInfo, false);
                    logger.debug("Shared stats updated successfully");
                } catch (error) {
                    logger.error("Error updating shared stats:", error);
                    // Don't fail the entire save if shared stats update fails
                }
            }
            
            return Promise.resolve();
        } catch (error) {
            logger.error("Error saving character:", error);
            // 409 = another session saved a newer version — surface it to the UI
            if (error instanceof ApiError && error.status === 409) {
                setSaveConflict(true);
                // Cancel the pending-save retry so we don't loop
                pendingSaveRef.current = false;
                return Promise.resolve();
            }
            return Promise.reject(error);
        } finally {
            clearTimeout(saveTimeout);
            isSavingRef.current = false;
            setIsSaving(false);
            if (pendingSaveRef.current) {
                pendingSaveRef.current = false;
                // Use saveCharacterRef (latest version) so the retry picks up the
                // server-refreshed updatedAt rather than the stale closure value.
                setTimeout(() => saveCharacterRef.current?.(), 0);
            }
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- isSavingRef/pendingSaveRef/saveCharacterRef/wasJustSavedRef are refs (stable)
    }, [character, selectedFileId, isCreatingNewCharacter, isOnline, nativeUser, isSignedIn, getWordsmithFolderId, setCharacter, finishCreatingCharacter, setIsSaving, setSelectedFileId]);

    // Keep the ref current so the pending retry always calls the latest version of saveCharacter.
    // useLayoutEffect runs synchronously after mutations and before setTimeout, so the ref
    // is guaranteed to be fresh before any pending retry fires.
    useLayoutEffect(() => {
        saveCharacterRef.current = saveCharacter;
    });

    // Global debounced save for any character changes
    useEffect(() => {
        if (!isSignedIn && !nativeUser) {
            return;
        }

        // Skip if character was just loaded to prevent immediate save
        if (wasJustLoadedRef.current) {
            // logger.debug("ActiveCharacterContext: Character was just loaded, skipping auto-save debounce trigger");
            return;
        }

        // Skip if the character update merely reflects a server-confirmed save (updatedAt sync).
        // This prevents the pending-retry save from queuing yet another debounce round.
        if (wasJustSavedRef.current) {
            wasJustSavedRef.current = false;
            return;
        }

        // Clear existing timeout
        if (characterDebounceRef.current) {
            clearTimeout(characterDebounceRef.current);
        }

        const debounceTime = character.id ? AUTO_SAVE_DEBOUNCE_MS : NEW_CHARACTER_SAVE_DEBOUNCE_MS;

        characterDebounceRef.current = setTimeout(() => {
            // Skip saving if we're still in the process of creating a new character
            // and either the name or species is not set yet.
            // Also check !character.id because new characters might briefly exist in isCreatingNewCharacter=true
            // state with an ID if a duplicate name was found and it switched to update.
            if (isCreatingNewCharacter && (!character.species || !character.name)) {
                logger.debug("ActiveCharacterContext: Skipping auto-save: still creating new character (name/species missing).");
                return;
            }
            
            // A more general check for new characters that might not have an ID yet, even if isCreatingNewCharacter is false
            // (e.g. if app loads and no character files found, it goes into a new character state without explicitly setting isCreatingNewCharacter)
            if (!character.id && (!character.species || !character.name)) {
                 logger.debug("ActiveCharacterContext: Skipping auto-save: new character (no ID) missing name or species.");
                 return;
            }


            // Only save if character has essential identifying information
            if (character.species && character.species.length > 0 && character.name && character.name.length > 0) {
                logger.debug(`ActiveCharacterContext: Debounced save triggered for character: ${character.name}`);
                saveCharacter();
            } else {
                logger.debug("ActiveCharacterContext: Skipping auto-save: character missing name or species for general save.");
            }
        }, debounceTime);

        // Cleanup function
        return () => {
            if (characterDebounceRef.current) {
                clearTimeout(characterDebounceRef.current);
            }
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- JSON.stringify(character) intentionally deep-compares the full character object; individual properties are redundant
    }, [JSON.stringify(character), isSignedIn, isCreatingNewCharacter, saveCharacter]);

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