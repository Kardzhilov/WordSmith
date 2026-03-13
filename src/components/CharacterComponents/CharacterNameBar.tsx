import React, { useState, useEffect, useRef } from 'react';
import { TextField, IconButton, MenuItem } from '@mui/material';
import { FaCheck, FaPencilAlt } from 'react-icons/fa';
import speciesData from '../../data/speciesStartStats.json';
import { Character } from '../../types/Character';
import logger from '../../utils/logger';

interface CharacterNameBarProps {
    character: Character;
    handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
    isCreatingNewCharacter?: boolean;
}

const CharacterNameBar: React.FC<CharacterNameBarProps> = ({ 
    character, 
    handleChange,
    isCreatingNewCharacter = false
}) => {
    const [lockedFields, setLockedFields] = useState<{ [key: string]: boolean }>({
        name: !isCreatingNewCharacter && !!character.name,
        species: !isCreatingNewCharacter && !!character.species,
    });
    const [isNameEditing, setIsNameEditing] = useState<boolean>(!character.name || isCreatingNewCharacter);
    const nameDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    
    // Force edit mode for name and species when creating a new character
    // Otherwise, lock fields for existing characters.
    // Only runs when the character identity changes (id) or creation mode toggles —
    // NOT on every keystroke to character.name/species, which would close the editor.
    useEffect(() => {
        logger.debug("CharacterNameBar useEffect - isCreatingNewCharacter:", isCreatingNewCharacter);
        if (isCreatingNewCharacter) {
            setIsNameEditing(true);
            setLockedFields({
                name: false,
                species: false,
            });
        } else {
            // For existing characters, lock both fields if they have values
            if (character.name) {
                setIsNameEditing(false);
            } else {
                setIsNameEditing(true);
            }
            
            setLockedFields({
                name: !!character.name,
                species: !!character.species,
            });
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Only reset edit mode on character switch or creation mode change, not on every name/species keystroke
    }, [character.id, isCreatingNewCharacter]);

    const toggleLock = (field: string, forceLock?: boolean) => {
        // Don't allow locking fields for new characters
        if (isCreatingNewCharacter) {
            logger.debug("Cannot lock fields while creating new character");
            return;
        }
        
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
        logger.debug("Name changed:", e.target.value);
        // Call the parent handler first to update the character
        handleChange(e);
        
        // Cancel any existing timeout
        if (nameDebounceRef.current) {
            clearTimeout(nameDebounceRef.current);
        }
        
        // Only set up debounce if there's actual content and not creating a new character
        if (e.target.value && !isCreatingNewCharacter) {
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

    // Always show editors when creating a new character
    const shouldShowNameEditor = isNameEditing || isCreatingNewCharacter;
    const shouldShowSpeciesEditor = !lockedFields.species || !character.species || isCreatingNewCharacter;

    logger.debug("Render CharacterNameBar:", {
        isCreatingNewCharacter,
        shouldShowNameEditor,
        shouldShowSpeciesEditor,
        characterName: character.name,
        characterSpecies: character.species
    });

    // When creating a new character, show a simplified version
    if (isCreatingNewCharacter) {
        logger.debug("Rendering character creation form", {
            name: character.name,
            species: character.species
        });
        
        return (
            <h3>
                <TextField
                    label="Name"
                    variant="standard"
                    name="name"
                    value={character.name || ""}
                    onChange={handleChange}
                    placeholder="Character Name"
                    autoFocus
                    sx={{ marginRight: '10px', minWidth: '120px' }}
                />
                a Level <span>{character.level || 1}</span>&nbsp;
                <TextField
                    select
                    label="Species"
                    name="species"
                    value={character.species || ""}
                    onChange={handleChange}
                    variant="standard"
                    error={!character.species}
                    sx={{ minWidth: '120px', marginTop: '8px' }}
                >
                    <MenuItem value="" disabled>Select Species</MenuItem>
                    {Object.keys(speciesData).map(species => (
                        <MenuItem key={species} value={species}>{species}</MenuItem>
                    ))}
                </TextField>
            </h3>
        );
    }

    // Regular character editing view
    return (
        <h3>
            {!shouldShowNameEditor ? (
                <>
                    <span>{character.name}</span>
                    <IconButton onClick={() => toggleLock('name')} sx={toggleSx} aria-label="Edit character name">
                        <FaPencilAlt aria-hidden="true" />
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
                        autoFocus={!character.name}
                    />
                    {character.name && (
                        <IconButton onClick={() => toggleLock('name', true)} sx={toggleSx} aria-label="Confirm character name">
                            <FaCheck aria-hidden="true" />
                        </IconButton>
                    )}
                </>
            )}
            a Level <span>{character.level}</span>&nbsp;
            {!shouldShowSpeciesEditor ? (
                <>
                    <span>{character.species}</span>
                    <IconButton onClick={() => toggleLock('species')} sx={toggleSx} aria-label="Edit species">
                        <FaPencilAlt aria-hidden="true" />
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
                    {character.species && (
                        <IconButton onClick={() => toggleLock('species')} sx={toggleSx} aria-label="Confirm species">
                            <FaCheck aria-hidden="true" />
                        </IconButton>
                    )}
                </>
            )}
        </h3>
    );
};

export default CharacterNameBar;