import React, { useState, useEffect, useRef } from 'react';
import { TextField, IconButton, MenuItem } from '@mui/material';
import { FaCheck, FaPencilAlt } from 'react-icons/fa';
import speciesData from '../../data/speciesStartStats.json';
import { Character } from '../../types/Character';

interface CharacterNameBarProps {
    character: Character;
    handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
}

const CharacterNameBar: React.FC<CharacterNameBarProps> = ({ character, handleChange }) => {
    const [lockedFields, setLockedFields] = useState<{ [key: string]: boolean }>({
        name: false,
        species: false,
    });
    const [isNameEditing, setIsNameEditing] = useState<boolean>(!character.name);
    const nameDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Reset name editing state if character changes
    useEffect(() => {
        if (!character.name) {
            setIsNameEditing(true);
        }
    }, [character.id]); // Only when character ID changes (new character loaded)

    const toggleLock = (field: string, forceLock?: boolean) => {
        if (field === 'name') {
            // For name field, toggle the editing state
            const newEditingState = forceLock === undefined ? !isNameEditing : !forceLock;
            setIsNameEditing(newEditingState);
            
            // Clear any existing debounce timer
            if (nameDebounceRef.current) {
                clearTimeout(nameDebounceRef.current);
                nameDebounceRef.current = null;
            }
        } else {
            // For other fields, use the original toggle behavior
            setLockedFields(prevLockedFields => ({
                ...prevLockedFields,
                [field]: forceLock !== undefined ? forceLock : !prevLockedFields[field],
            }));
        }
    };

    // Handle name input with debounced locking
    const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        // Call the parent handler first to update the character
        handleChange(e);
        
        // Cancel any existing timeout
        if (nameDebounceRef.current) {
            clearTimeout(nameDebounceRef.current);
        }
        
        // Only set up debounce if there's actual content
        if (e.target.value) {
            // Set up new timeout to lock the field after 30 seconds
            nameDebounceRef.current = setTimeout(() => {
                if (e.target.value) { // Double check value is still there
                    setIsNameEditing(false);
                }
            }, 30000); // 30 seconds
        }
    };

    // Clean up timeout on unmount
    useEffect(() => {
        return () => {
            if (nameDebounceRef.current) {
                clearTimeout(nameDebounceRef.current);
            }
        };
    }, []);

    const toggleSx = { fontSize: 10 };

    return (
        <h3>
            {!isNameEditing && character.name ? (
                <>
                    <span>{character.name}</span>
                    <IconButton onClick={() => toggleLock('name')} sx={toggleSx}>
                        <FaPencilAlt />
                    </IconButton>
                </>
            ) : (
                <>
                    <TextField
                        id="standard-basic"
                        label={character.name ? "" : "Name"}
                        variant="standard"
                        name="name"
                        value={character.name}
                        onChange={handleNameChange}
                        placeholder="Character Name"
                    />
                    <IconButton onClick={() => toggleLock('name', true)} sx={toggleSx}>
                        <FaCheck />
                    </IconButton>
                </>
            )}
            a Level <span>{character.level}</span>&nbsp;
            {!lockedFields.species && character.species ? (
                <>
                    <span>{character.species}</span>
                    <IconButton onClick={() => toggleLock('species')} sx={toggleSx}>
                        <FaPencilAlt />
                    </IconButton>
                </>
            ) : (
                <>
                    <TextField
                        select
                        label="Species"
                        name="species"
                        value={character.species}
                        onChange={handleChange}
                        variant="standard"
                    >
                        <MenuItem value="" disabled>Select Species</MenuItem>
                        {Object.keys(speciesData).map(species => (
                            <MenuItem key={species} value={species}>{species}</MenuItem>
                        ))}
                    </TextField>
                    <IconButton onClick={() => toggleLock('species')} sx={toggleSx}>
                        <FaCheck />
                    </IconButton>
                </>
            )}
        </h3>
    );
};

export default CharacterNameBar;