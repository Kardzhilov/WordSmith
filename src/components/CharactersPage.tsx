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
import { ActiveCharacterContext } from "./contexts/ActiveCharacter";
import { Modal, Button, IconButton, Paper, TextField, MenuItem, Box } from '@mui/material';

const CharacterPage = () => {
    const { character, setCharacter, selectedFileId, setSelectedFileId } = useContext(ActiveCharacterContext);
    
    const [activePage, setActivePage] = useState<
        "character" | "inventory" | "notes" | "combat" | "time"
    >( "character" );

    const { isSignedIn } = useContext(AuthContext); 

    const debounceTimeout = useRef<number | null>(null);
    const prevCharacterRef = useRef<Character | null>(null);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setCharacter(prevCharacter => {
            const updatedCharacter = {
                ...prevCharacter,
                [name]: name === "level" || name === "xp" || name === "currentHealth" || name === "maxHealth" || name === "defense" || name === "regenerationRate" || name === "currentStamina" || name === "maxStamina" || name === "speed" ? parseInt(value) : value,
            };
            if (name === "species") {
                const speciesStats = (speciesData as SpeciesStatsData)[value];
                updatedCharacter.growthGain = speciesStats.levelStats.growthGain.amount;
                updatedCharacter.currentHealth = speciesStats.baseStats.health;
                updatedCharacter.maxHealth = speciesStats.baseStats.health;
                updatedCharacter.defense = speciesStats.baseStats.defense;
                updatedCharacter.regenerationRate = speciesStats.baseStats.regeneration;
                updatedCharacter.currentStamina = speciesStats.baseStats.stamina;
                updatedCharacter.maxStamina = speciesStats.baseStats.stamina;
                updatedCharacter.speed = speciesStats.baseStats.speed;
            }
            if (name === "xp") {
                return levelUp(updatedCharacter);
            }
            return updatedCharacter;
        });
    };

    const saveCharacter = async () => {
        const characterData = JSON.stringify(character);
        while ( selectedFileId === '-1' ) {
            await new Promise(resolve => setTimeout(resolve, 10));
        }
            
        if (selectedFileId) {
            try {
                // Update the existing file
                await updateFileInFolder(characterData, character.name, selectedFileId);
                setCharacter(prevCharacter => ({
                    ...prevCharacter,
                    id: selectedFileId // Ensure the id is set when updating
                }));
            } catch (error) {
                console.error("Error updating file:", error);
                // Handle the case where the file ID is not found
                setSelectedFileId('');
                setCharacter(prevCharacter => ({
                    ...prevCharacter,
                    id: ''
                }));
            }
        } else {
            setSelectedFileId('-1');
            // Create a new file
            const newFileId = await createFileInFolder(characterData, character.name);
            setSelectedFileId(newFileId); // Set the new file ID as the selected file
            setCharacter(prevCharacter => ({
                ...prevCharacter,
                id: newFileId // Set the id property
            }));
        }
    };

    const debounceSaveCharacter = () => {
        if (debounceTimeout.current) {
            clearTimeout(debounceTimeout.current);
        }
        debounceTimeout.current = setTimeout(() => {
            if (JSON.stringify(character) !== JSON.stringify(prevCharacterRef.current)) {
                saveCharacter();
                prevCharacterRef.current = character;
            }
        }, 2000); // Adjust the delay as needed
    };

    useEffect(() => {
        if (isSignedIn && character.species.length > 0) {
            debounceSaveCharacter();
        }
    }, [character]);

    const getFinalStat = (baseStat: number, modifier?: number) => {
        return baseStat + (modifier || 0);
    };

    const calculateFinalStats = (character: Character) => {
        return {
            maxHealth: getFinalStat(character.maxHealth, character.modifiers?.maxHealth),
            defense: getFinalStat(character.defense, character.modifiers?.defense),
            regenerationRate: getFinalStat(character.regenerationRate, character.modifiers?.regenerationRate),
            maxStamina: getFinalStat(character.maxStamina, character.modifiers?.maxStamina),
            speed: getFinalStat(character.speed, character.modifiers?.speed)
        };
    };

    const finalStats = calculateFinalStats(character);

    return (
        <Paper elevation={0} sx={{mt: 'auto', height: 'calc(100vh - 64px)', overflow: 'auto'}}>
            <SideBar character={character} setCharacter={setCharacter} setActivePage={setActivePage} activePage={activePage} />
            <CharacterNameBar 
                character={character} 
                handleChange={handleChange} 
            />
            {activePage === 'character' && (
                <SubPageCharacter
                    character={character}
                    finalStats={finalStats}
                    handleChange={handleChange}
                    setCharacter={setCharacter}
                />
            )}
            {activePage === 'inventory' && (
                <SubPageInventory
                    character={character}
                    setCharacter={setCharacter}
                />
            )}
            {activePage === 'notes' && (
                <SubPageNotes
                    character={character}
                    setCharacter={setCharacter}
                />
            )}
            {activePage === 'combat' && (
                <SubPageCombat
                    character={character}
                    finalStats={finalStats}
                    setCharacter={setCharacter}
                />
            )}
            {activePage === 'time' && (
                <SubPageTime
                    character={character}
                    setCharacter={setCharacter}
                />
            )}
        </Paper>
    );
};

export default CharacterPage;