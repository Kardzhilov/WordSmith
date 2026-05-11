import React from 'react';
import { Character, CharacterModifiers } from '../../types/Character';
import { Table, TableBody, TableCell, TableRow, TextField } from '@mui/material';

type CharacterModifiersProps = {
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
};

const CharacterModifiersBase: React.FC<CharacterModifiersProps> = ({ character, setCharacter }) => {
    const handleModifierChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const fieldName = name.split('.')[1] as keyof CharacterModifiers;
        setCharacter(prevCharacter => {
            const updatedCharacter = {
                ...prevCharacter,
                modifiers: {
                    ...prevCharacter.modifiers,
                    [fieldName]: parseInt(value) || 0
                }
            };
            if (fieldName === 'wordsNum') {
                const totalWordsNum = updatedCharacter.wordsNum + (updatedCharacter.modifiers?.wordsNum || 0);
                if (updatedCharacter.words.length > totalWordsNum) {
                    updatedCharacter.words = updatedCharacter.words.slice(0, totalWordsNum);
                } else {
                    while (updatedCharacter.words.length < totalWordsNum) {
                        updatedCharacter.words.push(""); // Add empty strings to match wordsNum
                    }
                }
            }
            return updatedCharacter;
        });
    };

    const renderFieldWithModifier = (label: string, fieldName: string) => (
        <TableRow key={fieldName}>
            <TableCell>{label}</TableCell>
            <TableCell>
                <TextField
                    type="number"
                    name={`modifiers.${fieldName}`}
                    value={character.modifiers?.[fieldName as keyof CharacterModifiers] || 0}
                    onChange={handleModifierChange}
                    placeholder={`${label} Modifier`}
                    variant="outlined"
                    size="small"
                />
            </TableCell>
        </TableRow>
    );

    return (
        <Table>
            <TableBody>
                {renderFieldWithModifier("Max Health", "maxHealth")}
                {renderFieldWithModifier("Max Stamina", "maxStamina")}
                {renderFieldWithModifier("Defense", "defense")}
                {renderFieldWithModifier("Regeneration Rate", "regenerationRate")}
                {renderFieldWithModifier("Speed", "speed")}
            </TableBody>
        </Table>
    );
};

export default CharacterModifiersBase;