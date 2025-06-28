import React, { createContext, useState, ReactNode } from 'react';
import { Character } from '../types/Character';

interface ActiveCharacterContextProps {
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
    selectedFileId: string;
    setSelectedFileId: React.Dispatch<React.SetStateAction<string>>;
    setCharacterToDefault: () => void;
}

const defaultCharacter: Character = {
    id: '',
    name: '',
    species: '',
    level: 0,
    xp: 0,
    growth: 0,
    growthGain: 0,
    age: 20, // Default starting age
    currentHealth: 0,
    maxHealth: 0,
    defense: 0,
    regenerationRate: 0,
    currentStamina: 0,
    maxStamina: 0,
    speed: 0,
    shield: false, // Default no shield equipped
    words: [],
    wordsNum: 0,
    favAbility: false,
    interjections: 0,
    inventory: [],
    creatures: [], // Default empty creatures array
    notes: {
        appearance: '',
        backstory: '',
        other: ''
    },
    modifiers: {},
    proficientWeapons: [],
    vitalityChecks: [],
    credits: 0
};

export const ActiveCharacterContext = createContext<ActiveCharacterContextProps>({
    character: defaultCharacter,
    setCharacter: () => {},
    selectedFileId: '',
    setSelectedFileId: () => {},
    setCharacterToDefault: () => {}
});

export const ActiveCharacterProvider = ({ children }: { children: ReactNode }) => {
    const [character, setCharacter] = useState<Character>(defaultCharacter);
    const [selectedFileId, setSelectedFileId] = useState<string>('');

    const setCharacterToDefault = () => {
        setCharacter(defaultCharacter);
        setSelectedFileId('');
    };

    return (
        <ActiveCharacterContext.Provider value={{ character, setCharacter, selectedFileId, setSelectedFileId, setCharacterToDefault }}>
            {children}
        </ActiveCharacterContext.Provider>
    );
};
