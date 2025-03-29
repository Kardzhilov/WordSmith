import React from 'react';
import { Character, LevelStatKeys } from '../../types/Character';
import { Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';

type CharacterModifiersWordsProps = {
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
};

const CharacterModifiersWords: React.FC<CharacterModifiersWordsProps> = ({ character, setCharacter }) => {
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

    const renderFieldWithModifier = (label: string, fieldName: string) => (
        <TableRow key={fieldName}>
            <TableCell>{label}</TableCell>
            <TableCell>
                <TextField
                    type="number"
                    name={`modifiers.${fieldName}`}
                    value={character.modifiers?.[fieldName as keyof typeof character.modifiers] || 0}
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
                {renderFieldWithModifier("Number of words", "wordsNum")}
            </TableBody>
        </Table>
    );
};

export default CharacterModifiersWords;