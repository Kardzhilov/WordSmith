import React, { useState } from 'react';
import { Box, TextField, Autocomplete, Typography, MenuItem, Accordion, AccordionSummary, AccordionDetails } from '@mui/material';
import { FaExpandAlt } from 'react-icons/fa';
import basicArmor from '../../../data/combat/basicArmor.json';

interface ArmorStatsEditorProps {
    armorStats?: {
        defense: number;
        maxExistingDefense: number | "*";
        type: "light" | "medium" | "heavy";
        description?: string;
    };
    onArmorStatsChange: (stats: { defense: number; maxExistingDefense: number | "*"; type: "light" | "medium" | "heavy"; description?: string }) => void;
}

const ArmorStatsEditor: React.FC<ArmorStatsEditorProps> = ({ armorStats, onArmorStatsChange }) => {
    const [customStats, setCustomStats] = useState(armorStats || { 
        defense: 0, 
        maxExistingDefense: "*" as "*" | number,
        type: "light" as "light" | "medium" | "heavy",
        description: '' 
    });

    const allArmor = [
        ...basicArmor.Armor.Light.map(a => ({ ...a, type: 'light' as const })),
        ...basicArmor.Armor.Medium.map(a => ({ ...a, type: 'medium' as const })),
        ...basicArmor.Armor.Heavy.map(a => ({ ...a, type: 'heavy' as const }))
    ];

    const armorOptions = allArmor.map(armor => ({
        label: `${armor.type.charAt(0).toUpperCase() + armor.type.slice(1)}: ${armor.name} (Defense: ${armor.defense_bonus}, Max Existing: ${armor.max_existing_defense})`,
        armor: armor
    }));

    const handleArmorSelect = (armor: { defense_bonus: number; max_existing_defense: string | number; type: string; name: string }) => {
        if (armor) {
            const newStats = {
                defense: armor.defense_bonus,
                maxExistingDefense: armor.max_existing_defense,
                type: armor.type,
                description: `${armor.type.charAt(0).toUpperCase() + armor.type.slice(1)} armor`
            };
            setCustomStats(newStats);
            onArmorStatsChange(newStats);
        }
    };

    const handleCustomChange = (field: string, value: string | number) => {
        const newStats = { ...customStats, [field]: value };
        setCustomStats(newStats);
        onArmorStatsChange(newStats);
    };

    return (
        <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" gutterBottom>Armor Statistics</Typography>
            
            <Accordion>
                <AccordionSummary expandIcon={<FaExpandAlt />}>
                    <Typography>Select from Basic Armor</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <Autocomplete
                        options={armorOptions}
                        getOptionLabel={(option) => option.label}
                        onChange={(_, newValue) => handleArmorSelect(newValue?.armor)}
                        renderInput={(params) => (
                            <TextField
                                {...params}
                                label="Search Basic Armor"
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
                <TextField
                    select
                    label="Armor Type"
                    value={customStats.type}
                    onChange={(e) => handleCustomChange('type', e.target.value)}
                    margin="dense"
                    sx={{ flex: 1 }}
                >
                    <MenuItem value="light">Light</MenuItem>
                    <MenuItem value="medium">Medium</MenuItem>
                    <MenuItem value="heavy">Heavy</MenuItem>
                </TextField>
            </Box>
            
            <TextField
                label="Max Existing Defense"
                value={customStats.maxExistingDefense}
                onChange={(e) => {
                    const value = e.target.value;
                    if (value === "*") {
                        handleCustomChange('maxExistingDefense', "*");
                    } else {
                        const num = parseInt(value);
                        if (!isNaN(num)) {
                            handleCustomChange('maxExistingDefense', num);
                        }
                    }
                }}
                margin="dense"
                fullWidth
                helperText="Use '*' for unlimited, or enter a number"
            />
            
            <TextField
                label="Armor Description"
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

export default ArmorStatsEditor;
