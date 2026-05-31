import React from 'react';
import { Character, CharacterModifiers } from '../../types/Character';
import { Table, TableBody, TableCell, TableRow } from '@mui/material';
import NumberField from '../common/NumberField';

type CharacterModifiersWordsProps = {
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
};

const CharacterModifiersWords: React.FC<CharacterModifiersWordsProps> = ({ character, setCharacter }) => {
    const handleModifierChange = (fieldName: keyof CharacterModifiers, nextValue: number) => {
        setCharacter(prevCharacter => {
            const updatedCharacter = {
                ...prevCharacter,
                modifiers: {
                    ...prevCharacter.modifiers,
                    [fieldName]: nextValue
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

    const renderFieldWithModifier = (label: string, fieldName: keyof CharacterModifiers) => (
        <TableRow key={fieldName}>
            <TableCell>{label}</TableCell>
            <TableCell>
                <NumberField
                    value={Number(character.modifiers?.[fieldName] ?? 0)}
                    onChange={(n) => handleModifierChange(fieldName, n)}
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