import React from 'react';
import { Box, Paper, Typography, Select, MenuItem, FormControl, InputLabel } from '@mui/material';
import { Character } from '../../../types/Character';
import channelingStones from '../../../data/channelingStones.json';
import ChannelingStoneIcon from '../ChannelingStoneIcon';

interface ChannelingStoneSectionProps {
    character: Character;
    onStoneChange: (stoneColor: string) => void;
}

const ChannelingStoneSection: React.FC<ChannelingStoneSectionProps> = ({ character, onStoneChange }) => {
    const isStoneAvailable = (stoneMinLevel: number) => {
        return character.level >= stoneMinLevel;
    };

    const getStoneModifier = (stoneColor: string) => {
        const stone = channelingStones.stones.find(stone => stone.color === stoneColor);
        return stone ? stone.modifier : 0;
    };

    return (
        <Paper elevation={3} sx={{ p: 2, mb: 3 }}>
            <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <ChannelingStoneIcon 
                    stoneColor={character.channelingStone || 'None'}
                    size={20}
                    style={{ marginRight: '8px' }}
                />
                Channeling Stone
            </Typography>
            <Typography variant="body2" sx={{ mb: 2 }}>
                Channeling stones allow you to use special combat abilities and empower your words. Higher tier stones reduce stamina cost of abilities.
            </Typography>
            <FormControl fullWidth>
                <InputLabel id="channeling-stone-label">Stone Color</InputLabel>
                <Select
                    labelId="channeling-stone-label"
                    value={character.channelingStone || 'None'}
                    onChange={(e) => onStoneChange(e.target.value)}
                    label="Stone Color"
                >
                    {channelingStones.stones.map((stone) => (
                        <MenuItem 
                            key={stone.color} 
                            value={stone.color}
                            disabled={stone.color !== 'None' && !isStoneAvailable(stone.minLevel)}
                            sx={{
                                fontWeight: stone.color === character.channelingStone ? 'bold' : 'normal'
                            }}
                        >
                            {stone.color === 'None' ? (
                                <>❌ {stone.color}</>
                            ) : (
                                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                    <ChannelingStoneIcon 
                                        stoneColor={stone.color}
                                        size={14}
                                        style={{ marginRight: '4px' }}
                                    />
                                    {stone.color}
                                    {stone.color !== 'None' && ` (Level ${stone.minLevel}+, Modifier: ${stone.modifier})`}
                                    {stone.color !== 'None' && !isStoneAvailable(stone.minLevel) && ' - Unavailable'}
                                    <ChannelingStoneIcon 
                                        stoneColor={stone.color}
                                        size={14}
                                        style={{ marginLeft: '4px' }}
                                    />
                                </Box>
                            )}
                        </MenuItem>
                    ))}
                </Select>
            </FormControl>
            {character.channelingStone && character.channelingStone !== 'None' && (
                <Typography variant="body2" sx={{ mt: 1, fontStyle: 'italic' }}>
                    Your {character.channelingStone} stone provides a modifier of {getStoneModifier(character.channelingStone)} to stamina costs.
                </Typography>
            )}
        </Paper>
    );
};

export default ChannelingStoneSection;
