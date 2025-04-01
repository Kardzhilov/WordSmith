import React, { useState } from 'react';
import { Box, Button, Typography, TextField, MenuItem } from '@mui/material';
import { Character } from '../../types/Character';
import restingData from '../../data/resting.json';

interface SubPageTimeProps {
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
}

const SubPageTime = ({ character: _, setCharacter }: SubPageTimeProps) => {
    const [days, setDays] = useState<number>(1);
    const [restType, setRestType] = useState<string>(restingData.rest[0].name);
    const [medicineType, setMedicineType] = useState<string>(restingData.medicine[0].name);

    const handlePassDays = () => {
        const restMultiplier = restingData.rest.find(rest => rest.name === restType)?.multiplier || 1;
        const medicineMultiplier = restingData.medicine.find(medicine => medicine.name === medicineType)?.multiplier || 1;
        const totalMultiplier = restMultiplier * medicineMultiplier;

        setCharacter(prev => {
            const newHealth = Math.min(Math.round(prev.currentHealth + prev.regenerationRate * totalMultiplier * days), prev.maxHealth);
            const newVitalityChecks = prev.vitalityChecks.slice(Math.min(days, prev.vitalityChecks.length));
            return {
                ...prev,
                currentHealth: newHealth,
                vitalityChecks: newVitalityChecks
            };
        });
    };

    return (
        <Box display="flex" flexDirection="column" justifyContent="center" alignItems="center" mt={2} className="subpage-content">
            <Typography variant="h6">Pass Time</Typography>
            <Box display="flex" flexDirection={{ xs: 'column', sm: 'row' }} justifyContent="center" alignItems="center" gap={2} mt={2}>
                <TextField
                    label="Days"
                    type="number"
                    value={days}
                    onChange={(e) => setDays(parseInt(e.target.value))}
                    sx={{ width: '6em' }}
                />
                <TextField
                    select
                    label="Rest Type"
                    value={restType}
                    onChange={(e) => setRestType(e.target.value)}
                >
                    {restingData.rest.map((rest) => (
                        <MenuItem key={rest.name} value={rest.name}>
                            {rest.name}
                        </MenuItem>
                    ))}
                </TextField>
                <TextField
                    select
                    label="Medicine Type"
                    value={medicineType}
                    onChange={(e) => setMedicineType(e.target.value)}
                >
                    {restingData.medicine.map((medicine) => (
                        <MenuItem key={medicine.name} value={medicine.name}>
                            {medicine.name}
                        </MenuItem>
                    ))}
                </TextField>
            </Box>
            <Button variant="contained" onClick={handlePassDays} sx={{ mt: 2 }}>
                Pass Days
            </Button>
        </Box>
    );
};

export default SubPageTime;
