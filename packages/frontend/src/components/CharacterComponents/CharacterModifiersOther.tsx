import React from 'react';
import { Character, CharacterModifiers } from '../../types/Character';
import { Table, TableBody, TableCell, TableRow } from '@mui/material';
import NumberField from '../common/NumberField';

type CharacterModifiersOtherProps = {
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
};

const CharacterModifiersOther: React.FC<CharacterModifiersOtherProps> = ({ character, setCharacter }) => {
    const handleModifierChange = (fieldName: keyof CharacterModifiers, nextValue: number) => {
        setCharacter(prevCharacter => {
            const updatedCharacter = {
                ...prevCharacter,
                modifiers: {
                    ...prevCharacter.modifiers,
                    [fieldName]: nextValue
                }
            };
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
                {renderFieldWithModifier("Number of special abilities", "numSpecialAbilities")}
            </TableBody>
        </Table>
    );
};

export default CharacterModifiersOther;
