import React, { createContext, useState, ReactNode, useContext, useEffect } from 'react';

import { Character } from '../../types/Character';
import { AuthContext } from './AuthContextProvider';
import { fetchFiles, handleFileSelect } from '../../logic/utils/gapiUtils';

const defaultCharacter: Character = {
    id: '',
    name: '',
    species: '',
    level: 1,
    xp: 0,
    growth: 0,
    growthGain: 0,
    currentHealth: 0,
    maxHealth: 0,
    defense: 0,
    regenerationRate: 0,
    currentStamina: 0,
    maxStamina: 0,
    speed: 0,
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
    vitalityChecks: []
};

export const ActiveCharacterContext = createContext<{
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
    selectedFileId: string;
    setSelectedFileId: React.Dispatch<React.SetStateAction<string>>;
    setCharacterToDefault: () => void;
    isLoading: boolean;
    isCreatingNewCharacter: boolean;
    setIsCreatingNewCharacter: React.Dispatch<React.SetStateAction<boolean>>;
}>({
    character: defaultCharacter,
    setCharacter: () => {},
    selectedFileId: '',
    setSelectedFileId: () => {},
    setCharacterToDefault: () => {},
    isLoading: false,
    isCreatingNewCharacter: false,
    setIsCreatingNewCharacter: () => {}
});

export const ActiveCharacterProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [character, setCharacter] = useState<Character>(defaultCharacter);
    const [selectedFileId, setSelectedFileId] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const {isSignedIn} = useContext(AuthContext);
    const [isCreatingNewCharacter, setIsCreatingNewCharacter] = useState<boolean>(false);

    // Used when explicitly creating a new character from the UI
    const setCharacterToDefault = () => {
        // Create a fresh copy of defaultCharacter to avoid reference issues
        const freshDefaultCharacter = JSON.parse(JSON.stringify(defaultCharacter));
        setCharacter(freshDefaultCharacter);
        setSelectedFileId('');
        // Set flag to prevent auto-loading
        setIsCreatingNewCharacter(true);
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
        // Check if we're making a targeted update (like updating a single word)
        const isTargetedUpdate = typeof newCharacterData === 'function';
        
        if (isTargetedUpdate) {
            // If it's a function update (like in handleWordChange), just pass it through
            console.log("Using function update for character");
            setCharacter(newCharacterData);
            return;
        }
        
        // If newCharacterData is null or undefined, log warning and don't update
        if (!newCharacterData) {
            console.warn("Attempted to set character with null or undefined data");
            return;
        }
        
        try {
            // For full object updates, ensure safety by making a deep copy
            const safeCharacter = JSON.parse(JSON.stringify({
                ...defaultCharacter,
                ...newCharacterData
            }));
            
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
            
            // console.log("Setting character safely:", safeCharacter);
            setCharacter(safeCharacter);
        } catch (error) {
            console.error("Error setting character safely:", error);
        }
    };

    // Load character when signed in
    useEffect(() => {
        if (!isSignedIn) {
            console.log("User not signed in, resetting to default character");
            resetCharacter(); // Use resetCharacter instead of setCharacterToDefault
            return;
        }

        if (isLoading) {
            console.log("Already loading character, skipping");
            return;
        }

        // Don't try to load a character if we're creating a new one
        if (isCreatingNewCharacter) {
            console.log("Creating new character, skipping auto-load");
            return;
        }

        if (selectedFileId === '') {
            console.log("Attempting to load character from Google Drive...");
            setIsLoading(true);
            
            fetchFiles().then(files => {
                console.log("Fetched files:", files);
                if (!files || files.length === 0) {
                    console.log("No character files found");
                    setIsLoading(false);
                    return;
                }
                
                // Filter out any userPreferences files that might be in the main directory
                const characterFiles = files.filter((file: { name: string; id: string }) => file.name !== 'userPreferences');
                
                if (characterFiles.length === 0) {
                    console.log("No character files found after filtering");
                    setIsLoading(false);
                    return;
                }
                
                const file = characterFiles[0];
                console.log("Loading character from file:", file.name, file.id);
                setSelectedFileId(file.id);
                
                handleFileSelect(file.id, (loadedCharacter) => {
                    console.log("Character loaded from Google Drive:", loadedCharacter);
                    safeSetCharacter(loadedCharacter);
                    setIsLoading(false);
                });
            }).catch(error => {
                console.error("Error loading character:", error);
                setIsLoading(false);
            });
        }
    }, [isSignedIn, selectedFileId, isLoading, isCreatingNewCharacter]);

    return (
        <ActiveCharacterContext.Provider value={{ 
            character, 
            setCharacter: safeSetCharacter, 
            selectedFileId, 
            setSelectedFileId, 
            setCharacterToDefault,
            isLoading,
            isCreatingNewCharacter,
            setIsCreatingNewCharacter
        }}>
            {children}
        </ActiveCharacterContext.Provider>
    );
};