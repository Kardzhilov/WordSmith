import React, { createContext, useState, ReactNode, useContext, useEffect, useRef } from 'react';

import { Character } from '../../types/Character';
import { AuthContext } from './AuthContextProvider';
import { fetchFiles, handleFileSelect, updateFileInFolder, createFileInFolder, ensureMainFolderExists } from '../../logic/utils/gapiUtils';

const defaultCharacter: Character = {
    id: '',
    name: '',
    species: '',
    level: 1,
    xp: 0,
    growth: 0,
    growthGain: 0,
    currentHealth: 1,
    maxHealth: 1,
    defense: 0,
    regenerationRate: 0,
    currentStamina: 1,
    maxStamina: 1,
    speed: 1,
    words: ["","",""],
    wordsNum: 3,
    favAbility: false,
    interjections: 0,
    inventory: [],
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
    saveCharacter: () => Promise<void>;
    isSaving: boolean;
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
    isSaving: false
});

export const ActiveCharacterProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [character, setCharacter] = useState<Character>(defaultCharacter);
    const [selectedFileId, setSelectedFileId] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const {isSignedIn} = useContext(AuthContext);
    const [isCreatingNewCharacter, setIsCreatingNewCharacter] = useState<boolean>(false);
    const [isSaving, setIsSaving] = useState<boolean>(false);
    const healthStaminaDebounceRef = useRef<NodeJS.Timeout | null>(null);
    const prevHealthRef = useRef<number | null>(null);
    const prevStaminaRef = useRef<number | null>(null);
    const prevMaxHealthRef = useRef<number | null>(null);
    const prevMaxStaminaRef = useRef<number | null>(null);
    // Flag to track if character was just loaded
    const wasJustLoadedRef = useRef<boolean>(false);
    // Add a new ref at the top of the component where other refs are defined
    const isCreatingFileRef = useRef<boolean>(false);
    // Add a new ref to store the WordSmith folder ID
    const wordsmithFolderIdRef = useRef<string | null>(null);
    // Add a flag to skip auto-loading after character creation
    const skipNextAutoLoadRef = useRef<boolean>(false);

    // Used when explicitly creating a new character from the UI
    const setCharacterToDefault = () => {
        console.log("Setting character to default and enabling creation mode");
        // Set flag to prevent auto-loading FIRST (before setting the character)
        setIsCreatingNewCharacter(true);
        
        // Create a fresh copy of defaultCharacter to avoid reference issues
        const freshDefaultCharacter = JSON.parse(JSON.stringify(defaultCharacter));
        
        // Reset character to defaults
        setCharacter(freshDefaultCharacter);
        setSelectedFileId('');
    };
    
    // Custom function to safely turn off creation mode without triggering auto-load
    const finishCreatingCharacter = () => {
        console.log("🎉 SUCCESSFULLY CREATED CHARACTER:", character.name, "the", character.species);
        console.log("Finishing character creation - preventing auto-load");
        skipNextAutoLoadRef.current = true; // Set flag to skip next auto-load
        setIsCreatingNewCharacter(false);
    };
    
    // Used for login reset, doesn't prevent auto-loading
    const resetCharacter = () => {
        // Create a fresh copy of defaultCharacter to avoid reference issues
        const freshDefaultCharacter = JSON.parse(JSON.stringify(defaultCharacter));
        setCharacter(freshDefaultCharacter);
        setSelectedFileId('');
        // Don't set isCreatingNewCharacter to true here
    };

    // Function to safely set character data
    const safeSetCharacter = (newCharacterData: any) => {
        if (!newCharacterData) {
            console.warn("Attempted to set character with null or undefined data");
            return;
        }
        
        try {
            // Log original data for debugging
            console.log("Setting character data:", typeof newCharacterData === 'function' ? 'Function update' : JSON.stringify(newCharacterData));
            
            // If it's a function update, apply it directly to current state
            if (typeof newCharacterData === 'function') {
                console.log("Function update detected");
                setCharacter(prevChar => {
                    const updatedChar = newCharacterData(prevChar);
                    console.log("Character after function update:", updatedChar);
                    return updatedChar;
                });
                return;
            }
            
            // For direct updates during character creation, just set the object directly
            if (isCreatingNewCharacter) {
                console.log("Direct update during character creation - setting directly");
                setCharacter(newCharacterData); // Use the object directly without merging
                return;
            }
            
            // For normal/full updates, parse the object more carefully
            // For full object updates, ensure safety by making a deep copy
            // When loading a character completely, don't merge with defaultCharacter
            // as this could preserve old state - just use the loaded data with defaults as fallback
            const isFullCharacterLoad = newCharacterData.id && newCharacterData.species;
            
            const safeCharacter = JSON.parse(JSON.stringify(
                isFullCharacterLoad 
                    ? { ...defaultCharacter, ...newCharacterData } 
                    : { ...defaultCharacter, ...character, ...newCharacterData }
            ));
            
            // Log the operation type
            console.log(isFullCharacterLoad 
                ? "Processing complete character load" 
                : "Processing partial character update");
            
            // Preserve the words array if it exists
            if (newCharacterData.words && Array.isArray(newCharacterData.words)) {
                safeCharacter.words = [...newCharacterData.words];
            } else if (!safeCharacter.words || !Array.isArray(safeCharacter.words)) {
                safeCharacter.words = ["", "", ""];
                safeCharacter.wordsNum = 3;
            }
            
            // Ensure words array has correct length
            const wordsNum = safeCharacter.wordsNum || 3;
            while (safeCharacter.words.length < wordsNum) {
                safeCharacter.words.push("");
            }
            
            // Ensure species is defined
            if (safeCharacter.species === undefined) {
                safeCharacter.species = "";
            }
            
            // Ensure name is defined
            if (safeCharacter.name === undefined) {
                safeCharacter.name = "";
            }
            
            // Ensure parties object is preserved and properly structured
            if (newCharacterData.parties) {
                // Make a deep copy of the parties data
                safeCharacter.parties = JSON.parse(JSON.stringify(newCharacterData.parties));
                
                // Ensure joinedParties is an array
                if (!Array.isArray(safeCharacter.parties.joinedParties)) {
                    safeCharacter.parties.joinedParties = [];
                }
            } else if (!safeCharacter.parties) {
                // Initialize empty parties object if it doesn't exist
                safeCharacter.parties = {
                    joinedParties: []
                };
            }
            
            // Log party information after character load
            if (safeCharacter.parties && safeCharacter.parties.activePartyId) {
                console.log(`Character has active party: ${safeCharacter.parties.activePartyId}`);
            }
            
            // Log final character state before updating
            console.log("Final character state:", safeCharacter);
            
            setCharacter(safeCharacter);
        } catch (error) {
            console.error("Error setting character safely:", error);
        }
    };

    // Load character when signed in
    useEffect(() => {
        if (!isSignedIn) {
            console.log("Not signed in, resetting character");
            resetCharacter();
            return;
        }
        
        // Skip loading if we're already in character creation mode
        if (isCreatingNewCharacter) {
            console.log("Character creation mode active, skipping auto-load");
            return;
        }
        
        // Skip loading if the flag is set and reset the flag
        if (skipNextAutoLoadRef.current) {
            console.log("Skipping auto-load due to flag");
            skipNextAutoLoadRef.current = false;
            return;
        }
        
        if (isCreatingFileRef.current) {
            console.log("File creation in progress, skipping auto-load");
            return;
        }
        
        // Skip if we're already loading
        if (isLoading) {
            console.log("Already loading character, skipping");
            return;
        }

        if (selectedFileId === '') {
            console.log("Attempting to load character from Google Drive...");
            setIsLoading(true);
            
            // No query needed - fetchFiles will look in the WordSmith folder by default
            fetchFiles().then(files => {
                console.log("Fetched files:", files);
                if (!files || files.length === 0) {
                    console.log("No character files found");
                    setIsLoading(false);
                    
                    // Add this fix: When no characters are found, create a new one automatically
                    if (!isCreatingNewCharacter && !skipNextAutoLoadRef.current) {
                        console.log("No characters found, creating a new character automatically");
                        setCharacterToDefault();
                    }
                    return;
                }
                
                // Filter out any userPreferences files that might be in the main directory
                const characterFiles = files.filter((file: { name: string; id: string }) => file.name !== 'userPreferences');
                
                if (characterFiles.length === 0) {
                    console.log("No character files found after filtering");
                    setIsLoading(false);
                    
                    // Same fix here for when filtered results are empty
                    if (!isCreatingNewCharacter && !skipNextAutoLoadRef.current) {
                        console.log("No character files after filtering, creating a new character automatically");
                        setCharacterToDefault();
                    }
                    return;
                }
                
                const file = characterFiles[0];
                console.log("Loading character from file:", file.name, file.id);
                setSelectedFileId(file.id);
                
                handleFileSelect(file.id, (loadedCharacter) => {
                    console.log("Character loaded from Google Drive:", loadedCharacter);
                    // Set flag to indicate character was just loaded - extend flag duration
                    wasJustLoadedRef.current = true;
                    safeSetCharacter(loadedCharacter);
                    setIsLoading(false);
                    
                    // Reset the flag after a longer delay to ensure all component updates happen first
                    setTimeout(() => {
                        console.log("Resetting just-loaded flag");
                        wasJustLoadedRef.current = false;
                    }, 3000); // Extend to 3 seconds to be safe
                });
            }).catch(error => {
                console.error("Error loading character:", error);
                setIsLoading(false);
            });
        }
    }, [isSignedIn, selectedFileId, isLoading, isCreatingNewCharacter]);

    // Track health and stamina changes to trigger debounced saves
    useEffect(() => {
        // Skip the first render
        if (prevHealthRef.current === null || prevStaminaRef.current === null || 
            prevMaxHealthRef.current === null || prevMaxStaminaRef.current === null) {
            prevHealthRef.current = character.currentHealth;
            prevStaminaRef.current = character.currentStamina;
            prevMaxHealthRef.current = character.maxHealth;
            prevMaxStaminaRef.current = character.maxStamina;
            return;
        }
        
        // Skip if character was just loaded
        if (wasJustLoadedRef.current) {
            console.log("Character was just loaded, skipping auto-save");
            // Still update refs for next comparison
            prevHealthRef.current = character.currentHealth;
            prevStaminaRef.current = character.currentStamina;
            prevMaxHealthRef.current = character.maxHealth;
            prevMaxStaminaRef.current = character.maxStamina;
            return;
        }

        // Check if health or stamina changed
        if (
            character.currentHealth !== prevHealthRef.current || 
            character.currentStamina !== prevStaminaRef.current ||
            character.maxHealth !== prevMaxHealthRef.current || 
            character.maxStamina !== prevMaxStaminaRef.current
        ) {
            console.log("Health or stamina values changed, triggering debounced save");
            
            // Clear existing timeout
            if (healthStaminaDebounceRef.current) {
                clearTimeout(healthStaminaDebounceRef.current);
            }
            
            // Set a new timeout for saving
            healthStaminaDebounceRef.current = setTimeout(() => {
                console.log("Debounce timeout completed, saving character");
                saveCharacter();
            }, 1500); // 1.5 second debounce for health/stamina changes
            
            // Update refs for next comparison
            prevHealthRef.current = character.currentHealth;
            prevStaminaRef.current = character.currentStamina;
            prevMaxHealthRef.current = character.maxHealth;
            prevMaxStaminaRef.current = character.maxStamina;
        }
        
        // Cleanup function
        return () => {
            if (healthStaminaDebounceRef.current) {
                clearTimeout(healthStaminaDebounceRef.current);
            }
        };
    }, [character.currentHealth, character.currentStamina, character.maxHealth, character.maxStamina]);

    // Add a function to get the WordSmith folder ID
    const getWordsmithFolderId = async (): Promise<string> => {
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
            console.error("Error getting WordSmith folder ID:", error);
            throw error;
        }
    };

    // Save character function
    const saveCharacter = async () => {
        // For new characters being created, don't throw an error if species isn't set yet
        // Just skip the save operation silently
        if (!character.species || character.species === '') {
            console.log("Skipping save: character species not set yet");
            return Promise.resolve(); // Resolve without error for new characters
        }

        // Don't continue if we're already saving
        if (isSaving) {
            console.log("Already saving, skipping duplicate save request");
            return Promise.resolve();
        }

        // Set a safety timeout to clear the saving state if it gets stuck
        const saveTimeout = setTimeout(() => {
            console.log("Save operation timed out, resetting save state");
            setIsSaving(false);
            isCreatingFileRef.current = false; // Also reset the file creation lock
        }, 30000); // 30 second timeout

        setIsSaving(true);
        try {
            // Create a deep copy of the character for saving
            const characterToSave = JSON.parse(JSON.stringify(character));
            
            // Make sure the ID is included in the data being saved
            if (character.id) {
                characterToSave.id = character.id;
            }
            
            const characterData = JSON.stringify(characterToSave);
            
            // Get the WordSmith folder ID
            const wordsmithFolderId = await getWordsmithFolderId();
            
            if (selectedFileId && selectedFileId !== '-1') {
                console.log("Updating existing file:", selectedFileId);
                await updateFileInFolder(selectedFileId, characterToSave.name || "unnamed_character", characterData, wordsmithFolderId);
                console.log("Character saved successfully!");
            } else {
                // Prevent duplicate file creation with lock
                if (isCreatingFileRef.current) {
                    console.log("File creation already in progress, waiting...");
                    // Wait a bit and then check if we now have a valid file ID
                    await new Promise(resolve => setTimeout(resolve, 2000));
                    
                    // After waiting, if we now have a valid file ID, use it instead of creating a new file
                    if (selectedFileId && selectedFileId !== '-1') {
                        console.log("File ID became available after waiting, updating instead of creating");
                        await updateFileInFolder(selectedFileId, characterToSave.name || "unnamed_character", characterData, wordsmithFolderId);
                        console.log("Character saved successfully!");
                        return Promise.resolve();
                    }
                }
                
                // Check if a file with the same name already exists in the WordSmith folder
                try {
                    if (characterToSave.name) {
                        const files = await fetchFiles(`name='${characterToSave.name}.txt' and '${wordsmithFolderId}' in parents and trashed=false`);
                        if (files && files.length > 0) {
                            console.log(`Found existing file with name "${characterToSave.name}" in WordSmith folder, updating instead of creating`);
                            const existingFileId = files[0].id;
                            setSelectedFileId(existingFileId);
                            await updateFileInFolder(existingFileId, characterToSave.name, characterData, wordsmithFolderId);
                            
                            // Update the character ID
                            setCharacter(prev => ({
                                ...prev,
                                id: existingFileId
                            }));
                            
                            console.log("Character updated successfully!");
                            return Promise.resolve();
                        }
                    }
                } catch (error) {
                    console.warn("Error checking for existing files:", error);
                    // Continue with file creation even if check fails
                }
                
                console.log("Creating new file in WordSmith folder");
                isCreatingFileRef.current = true; // Set the file creation lock
                setSelectedFileId('-1'); // Temporary ID
                
                try {
                    const fileId = await createFileInFolder(
                        wordsmithFolderId, // Use WordSmith folder as the parent folder ID
                        characterToSave.name || "unnamed_character",
                        characterData
                    );
                    console.log("New file created with ID:", fileId);
                    
                    // Update the selectedFileId state
                    setSelectedFileId(fileId);
                    
                    // Update the character with the new ID
                    setCharacter(prev => {
                        const updatedCharacter = { ...prev, id: fileId };
                        console.log("Updated character with ID:", updatedCharacter);
                        return updatedCharacter;
                    });
                    
                    if (isCreatingNewCharacter) {
                        console.log("Finishing character creation after save");
                        finishCreatingCharacter(); // Use our custom function instead of direct state update
                    }
                } catch (error) {
                    console.error("Error creating file:", error);
                    setSelectedFileId('');
                    throw error;
                } finally {
                    // Release the file creation lock
                    isCreatingFileRef.current = false;
                }
            }
            
            return Promise.resolve();
        } catch (error) {
            console.error("Error saving character:", error);
            return Promise.reject(error);
        } finally {
            clearTimeout(saveTimeout);
            setIsSaving(false);
        }
    };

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
            isSaving
        }}>
            {children}
        </ActiveCharacterContext.Provider>
    );
};