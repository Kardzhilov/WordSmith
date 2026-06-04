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

    useEffect(() => {
        logger.debug("CharacterNameBar useEffect - isCreatingNewCharacter:", isCreatingNewCharacter);
        if (isCreatingNewCharacter) {
            setIsNameEditing(true);
            setLockedFields({
                name: false,
                species: false,
            });
        } else {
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
        if (isCreatingNewCharacter) {
            logger.debug("Cannot lock fields while creating new character");
            return;
        }

        if (field === 'name') {
            const newEditingState = forceLock === undefined ? !isNameEditing : !forceLock;
            setIsNameEditing(newEditingState);

            if (nameDebounceRef.current) {
                clearTimeout(nameDebounceRef.current);
                nameDebounceRef.current = null;
            }
        } else {
            setLockedFields(prevLockedFields => ({
                ...prevLockedFields,
                [field]: forceLock !== undefined ? forceLock : !prevLockedFields[field],
            }));
        }
    };

    const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        logger.debug("Name changed:", e.target.value);
        handleChange(e);

        if (nameDebounceRef.current) {
            clearTimeout(nameDebounceRef.current);
        }

        if (e.target.value && !isCreatingNewCharacter) {
            nameDebounceRef.current = setTimeout(() => {
                if (e.target.value) {
                    setIsNameEditing(false);
                }
            }, 30000);
        }
    };

    useEffect(() => {
        return () => {
            if (nameDebounceRef.current) {
                clearTimeout(nameDebounceRef.current);
            }
        };
    }, []);

    const toggleSx = { fontSize: 10 };

    const shouldShowNameEditor = isNameEditing || isCreatingNewCharacter;
    const shouldShowSpeciesEditor = !lockedFields.species || !character.species || isCreatingNewCharacter;

    if (isCreatingNewCharacter) {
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