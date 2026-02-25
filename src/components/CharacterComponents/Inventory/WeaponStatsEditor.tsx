import React, { useState } from 'react';
import { Box, TextField, Autocomplete, Typography, Accordion, AccordionSummary, AccordionDetails } from '@mui/material';
import { FaExpandAlt } from 'react-icons/fa';
import basicWeapons from '../../../data/combat/basicWeapons.json';

interface WeaponStatsEditorProps {
    weaponStats?: {
        hit: number;
        damage: string;
        description?: string;
    };
    onWeaponStatsChange: (stats: { hit: number; damage: string; description?: string }) => void;
}

const WeaponStatsEditor: React.FC<WeaponStatsEditorProps> = ({ weaponStats, onWeaponStatsChange }) => {
    const [customStats, setCustomStats] = useState(weaponStats || { hit: 0, damage: '', description: '' });

    const allWeapons = [
        ...basicWeapons.Melee.map(w => ({ ...w, type: 'Melee' })),
        ...basicWeapons.Ranged.map(w => ({ ...w, type: 'Ranged' }))
    ];

    const weaponOptions = allWeapons.map(weapon => ({
        label: `${weapon.type}: ${weapon.name} (Hit: ${weapon.hit}, Damage: ${weapon.damage})`,
        weapon: weapon
    }));

    const handleWeaponSelect = (weapon: { hit: string; damage: string; description?: string; type: string; name: string }) => {
        if (weapon) {
            const newStats = {
                hit: weapon.hit,
                damage: weapon.damage,
                description: weapon.description || `${weapon.type} weapon`
            };
            setCustomStats(newStats);
            onWeaponStatsChange(newStats);
        }
    };

    const handleCustomChange = (field: string, value: string | number) => {
        const newStats = { ...customStats, [field]: value };
        setCustomStats(newStats);
        onWeaponStatsChange(newStats);
    };

    return (
        <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" gutterBottom>Weapon Statistics</Typography>
            
            <Accordion>
                <AccordionSummary expandIcon={<FaExpandAlt />}>
                    <Typography>Select from Basic Weapons</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <Autocomplete
                        options={weaponOptions}
                        getOptionLabel={(option) => option.label}
                        onChange={(_, newValue) => handleWeaponSelect(newValue?.weapon)}
                        renderInput={(params) => (
                            <TextField
                                {...params}
                                label="Search Basic Weapons"
                                fullWidth
                                margin="dense"
                            />
                        )}
                    />
                </AccordionDetails>
            </Accordion>

            <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
                <TextField
                    label="Hit Modifier"
                    type="number"
                    value={customStats.hit}
                    onChange={(e) => handleCustomChange('hit', parseInt(e.target.value) || 0)}
                    margin="dense"
                    sx={{ flex: 1 }}
                />
                <TextField
                    label="Damage"
                    value={customStats.damage}
                    onChange={(e) => handleCustomChange('damage', e.target.value)}
                    margin="dense"
                    sx={{ flex: 1 }}
                />
            </Box>
            <TextField
                label="Weapon Description"
                value={customStats.description || ''}
                onChange={(e) => handleCustomChange('description', e.target.value)}
                fullWidth
                margin="dense"
                multiline
                rows={2}
            />
        </Box>
    );
};

export default WeaponStatsEditor;
