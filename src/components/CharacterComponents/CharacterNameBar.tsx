import React, { useState } from 'react';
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

    const toggleLock = (field: string) => {
        setLockedFields(prevLockedFields => ({
            ...prevLockedFields,
            [field]: !prevLockedFields[field],
        }));
    };

    const toggleSx =  { fontSize: 10 };

    return (
        <h3>
            {!lockedFields.name && character.name ? (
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
                        onChange={handleChange}
                        placeholder="Character Name"
                    />
                    <IconButton onClick={() => toggleLock('name')} sx={toggleSx}>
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