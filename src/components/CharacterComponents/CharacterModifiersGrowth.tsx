import React from 'react';
import { Character, LevelStatKeys } from '../../types/Character';
import { Table, TableBody, TableCell, TableRow, TextField } from '@mui/material';
import speciesData from '../../data/speciesStartStats.json';

type CharacterModifiersProps = {
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
};

const CharacterModifiersGrowth: React.FC<CharacterModifiersProps> = ({ character, setCharacter }) => {

    const handleLevelModifierChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const [modifiersKey, levelStatsKey, fieldName, subField] = name.split('.') as [string, string, LevelStatKeys, string];
        
        setCharacter(prevCharacter => {
            if (modifiersKey === 'modifiers' && levelStatsKey === 'levelStats') {
                const updatedCharacter = {
                    ...prevCharacter,
                    modifiers: {
                        ...prevCharacter.modifiers,
                        levelStats: {
                            ...prevCharacter.modifiers?.levelStats,
                            [fieldName]: {
                                ...(prevCharacter.modifiers?.levelStats?.[fieldName] || {}),
                                [subField]: parseInt(value) || 0
                            }
                        }
                    }
                };
                if (fieldName === 'growth') {
                    let spentBonus = updatedCharacter.modifiers?.levelStats?.growthGainedAsBonus?.amount || 0;
                    const modGrowth = updatedCharacter.modifiers?.levelStats?.growth?.amount || 0;
                    const change = modGrowth - spentBonus;
                    const newGrowth = updatedCharacter.growth + change;
                    updatedCharacter.growth = newGrowth;
                    spentBonus += change;
                    updatedCharacter.modifiers.levelStats.growthGainedAsBonus = { amount: spentBonus };
                }
                return updatedCharacter;
            }
            return prevCharacter;
        });
    };

    const renderStatRow = (label: string, fieldName: LevelStatKeys) => {
        const speciesStats = (speciesData as Record<string, { levelStats?: Record<string, { amount?: number; cost?: number }> }>)[character.species]?.levelStats;
        const baseAmount = speciesStats?.[fieldName]?.amount || 0;
        const baseCost = speciesStats?.[fieldName]?.cost || 0;
        const amountModifier = character.modifiers?.levelStats?.[fieldName]?.amount || 0;
        const costModifier = character.modifiers?.levelStats?.[fieldName]?.cost || 0;

        return (
            <TableRow key={fieldName}>
                <TableCell sx={{ width: '30%' }}>{label}</TableCell>
                <TableCell sx={{ width: '70%' }}>
                    Gain {baseAmount} + 
                    <TextField
                        type="number"
                        name={`modifiers.levelStats.${fieldName}.amount`}
                        value={amountModifier}
                        onChange={handleLevelModifierChange}
                        placeholder="Modifier"
                        variant="outlined"
                        size="small"
                        sx={{ width: '60px', mx: 1 }}
                    />
                    {label} <br /> per {baseCost} + 
                    <TextField
                        type="number"
                        name={`modifiers.levelStats.${fieldName}.cost`}
                        value={costModifier}
                        onChange={handleLevelModifierChange}
                        placeholder="Modifier"
                        variant="outlined"
                        size="small"
                        sx={{ width: '60px', mx: 1 }}
                    />
                    Growth points spent
                </TableCell>
            </TableRow>
        );
    };

    const renderLevelStatFieldWithModifier = (label: string, fieldName: LevelStatKeys) => (
        <TableRow key={fieldName}>
            <TableCell sx={{ width: '30%' }}>{label}</TableCell>
            <TableCell sx={{ width: '70%' }}>
                <TextField
                    type="number"
                    name={`modifiers.levelStats.${fieldName}.amount`}
                    value={character.modifiers?.levelStats?.[fieldName]?.amount || 0}
                    onChange={handleLevelModifierChange}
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
                {renderLevelStatFieldWithModifier("Bonus Growth", "growth")}
                {renderLevelStatFieldWithModifier("Growth Gain Per Level", "growthGain")}
                {renderStatRow("Health", "health")}
                {renderStatRow("Stamina", "stamina")}
                {renderStatRow("Regeneration", "regeneration")}
                {renderStatRow("Speed", "speed")}
                {renderStatRow("Defense", "defense")}
            </TableBody>
        </Table>
    );
};

export default CharacterModifiersGrowth;