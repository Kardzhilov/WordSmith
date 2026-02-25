import React, { useState } from 'react';
import { Box, TextField, Autocomplete, Typography, Accordion, AccordionSummary, AccordionDetails } from '@mui/material';
import { FaExpandAlt } from 'react-icons/fa';
import basicShields from '../../../data/combat/basicShields.json';

interface ShieldStatsEditorProps {
    shieldStats?: {
        defense: number;
        description?: string;
    };
    onShieldStatsChange: (stats: { defense: number; description?: string }) => void;
}

const ShieldStatsEditor: React.FC<ShieldStatsEditorProps> = ({ shieldStats, onShieldStatsChange }) => {
    const [customStats, setCustomStats] = useState(shieldStats || { defense: 0, description: '' });

    const allShields = [
        ...basicShields.Shields.Light.map(s => ({ ...s, type: 'Light' })),
        ...basicShields.Shields.Medium.map(s => ({ ...s, type: 'Medium' })),
        ...basicShields.Shields.Heavy.map(s => ({ ...s, type: 'Heavy' }))
    ];

    const shieldOptions = allShields.map(shield => ({
        label: `${shield.type}: ${shield.name} (Defense: ${shield.defense_bonus}, Two-handed: ${shield.two_handed ? 'Yes' : 'No'})`,
        shield: shield
    }));

    const handleShieldSelect = (shield: { defense_bonus: number; two_handed: boolean; type: string; name: string }) => {
        if (shield) {
            const newStats = {
                defense: shield.defense_bonus,
                description: `${shield.type} shield${shield.two_handed ? ' (two-handed)' : ''}`
            };
            setCustomStats(newStats);
            onShieldStatsChange(newStats);
        }
    };

    const handleCustomChange = (field: string, value: string | number) => {
        const newStats = { ...customStats, [field]: value };
        setCustomStats(newStats);
        onShieldStatsChange(newStats);
    };

    return (
        <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" gutterBottom>Shield Statistics</Typography>
            
            <Accordion>
                <AccordionSummary expandIcon={<FaExpandAlt />}>
                    <Typography>Select from Basic Shields</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <Autocomplete
                        options={shieldOptions}
                        getOptionLabel={(option) => option.label}
                        onChange={(_, newValue) => handleShieldSelect(newValue?.shield)}
                        renderInput={(params) => (
                            <TextField
                                {...params}
                                label="Search Basic Shields"
                                fullWidth
                                margin="dense"
                            />
                        )}
                    />
                </AccordionDetails>
            </Accordion>

            <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
                <TextField
                    label="Defense Bonus"
                    type="number"
                    value={customStats.defense}
                    onChange={(e) => handleCustomChange('defense', parseInt(e.target.value) || 0)}
                    margin="dense"
                    sx={{ flex: 1 }}
                />
            </Box>
            
            <TextField
                label="Shield Description"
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

export default ShieldStatsEditor;
