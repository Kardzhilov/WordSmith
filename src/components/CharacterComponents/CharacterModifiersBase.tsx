import React from 'react';
import { Character, LevelStatKeys } from '../../types/Character';
import { Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';

type CharacterModifiersProps = {
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
};

const CharacterModifiersBase: React.FC<CharacterModifiersProps> = ({ character, setCharacter }) => {
    const handleModifierChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const fieldName = name.split('.')[1] as keyof Character['modifiers'];
        setCharacter(prevCharacter => {
            const updatedCharacter = {
                ...prevCharacter,
                modifiers: {
                    ...prevCharacter.modifiers,
                    [fieldName]: parseInt(value)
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

    const renderFieldWithModifier = (label: string, fieldName: keyof Character['modifiers']) => (
        <TableRow key={fieldName}>
            <TableCell>{label}</TableCell>
            <TableCell>
                <TextField
                    type="number"
                    name={`modifiers.${fieldName}`}
                    value={character.modifiers?.[fieldName] || 0}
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