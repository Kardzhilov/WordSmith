import React from 'react';
import { Character } from '../../types/Character';
import { Table, TableBody, TableCell, TableRow, TextField } from '@mui/material';

type CharacterModifiersOtherProps = {
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
};

const CharacterModifiersOther: React.FC<CharacterModifiersOtherProps> = ({ character, setCharacter }) => {
    const handleModifierChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const fieldName = name.split('.')[1] as keyof Character['modifiers'];
        setCharacter(prevCharacter => {
            const updatedCharacter = {
                ...prevCharacter,
                modifiers: {
                    ...prevCharacter.modifiers,
                    [fieldName]: parseInt(value) || 0
                }
            };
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
                {renderFieldWithModifier("Number of special abilities", "numSpecialAbilities")}
            </TableBody>
        </Table>
    );
};

export default CharacterModifiersOther;
