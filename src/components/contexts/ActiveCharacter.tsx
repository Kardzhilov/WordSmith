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
}>({
    character: defaultCharacter,
    setCharacter: () => {},
    selectedFileId: '',
    setSelectedFileId: () => {},
    setCharacterToDefault: () => {}
});

export const ActiveCharacterProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [character, setCharacter] = useState<Character>(defaultCharacter);
    const [selectedFileId, setSelectedFileId] = useState<string>('');
    const {isSignedIn} = useContext(AuthContext);

    const setCharacterToDefault = () => {
        setCharacter(defaultCharacter);
        setSelectedFileId('');
    };

    useEffect(() => {
        if (!isSignedIn || character != defaultCharacter) return;
        fetchFiles().then(files => {
            if (files.length === 0) return;
            const file = files[0];
            setSelectedFileId(file.id);
            handleFileSelect(file.id, setCharacter);
        });
    }, [isSignedIn]);

    return (
        <ActiveCharacterContext.Provider value={{ character, setCharacter, selectedFileId, setSelectedFileId, setCharacterToDefault }}>
            {children}
        </ActiveCharacterContext.Provider>
    );
};