import React, { useState } from 'react';
import {
    Box,
    Button,
    Typography,
    TextField,
    MenuItem,
    Modal,
    Paper,
    Divider
} from '@mui/material';
import { Character } from '../../types/Character';
import restingData from '../../data/resting.json';

interface PassTimeModalProps {
    open: boolean;
    onClose: () => void;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
}

const PassTimeModal: React.FC<PassTimeModalProps> = ({ open, onClose, setCharacter }) => {
    const [days, setDays] = useState<number>(1);
    const [restType, setRestType] = useState<string>(restingData.rest[0].name);
    const [medicineType, setMedicineType] = useState<string>(restingData.medicine[0].name);

    const handleConfirmPassDays = () => {
        const restMultiplier = restingData.rest.find(rest => rest.name === restType)?.multiplier || 1;
        const medicineMultiplier = restingData.medicine.find(medicine => medicine.name === medicineType)?.multiplier || 1;
        const totalMultiplier = restMultiplier * medicineMultiplier;

        setCharacter(prev => {
            const newHealth = Math.min(Math.round(prev.currentHealth + prev.regenerationRate * totalMultiplier * days), prev.maxHealth);
            const newVitalityChecks = prev.vitalityChecks.slice(Math.min(days, prev.vitalityChecks.length));
            const newAge = (prev.age || 0) + days; // Increment age by the number of days
            return {
                ...prev,
                currentHealth: newHealth,
                vitalityChecks: newVitalityChecks,
                age: newAge
            };
        });
        onClose(); // Close modal after passing days
    };

    return (
        <Modal open={open} onClose={onClose}>
            <Paper sx={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                width: '90%',
                maxWidth: '500px',
                bgcolor: 'background.paper',
                boxShadow: 24,
                borderRadius: 1,
                display: 'flex',
                flexDirection: 'column'
            }}>
                <Box sx={{ p: 3, borderBottom: 1, borderColor: 'divider' }}>
                    <Typography variant="h6" component="h2">
                        Pass Time
                    </Typography>
                </Box>
                <Box sx={{ p: 3, overflowY: 'auto' }}>
                    <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'center', alignItems: 'center', gap: 2, mt: 1 }}>
                        <TextField
                            label="Days"
                            type="number"
                            value={days}
                            onChange={(e) => setDays(Math.max(1, parseInt(e.target.value)))}
                            slotProps={{ htmlInput: { min: 1 } }}
                            sx={{ width: { xs: '100%', sm: '8em' } }}
                            size="small"
                        />
                        <TextField
                            select
                            label="Rest Type"
                            value={restType}
                            onChange={(e) => setRestType(e.target.value)}
                            sx={{ width: '100%' }}
                            size="small"
                        >
                            {restingData.rest.map((rest) => (
                                <MenuItem key={rest.name} value={rest.name}>
                                    {rest.name} (x{rest.multiplier} Regen)
                                </MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            select
                            label="Medicine Type"
                            value={medicineType}
                            onChange={(e) => setMedicineType(e.target.value)}
                            sx={{ width: '100%' }}
                            size="small"
                        >
                            {restingData.medicine.map((medicine) => (
                                <MenuItem key={medicine.name} value={medicine.name}>
                                    {medicine.name} (x{medicine.multiplier} Regen)
                                </MenuItem>
                            ))}
                        </TextField>
                    </Box>
                </Box>
                <Divider />
                <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                    <Button onClick={onClose} color="inherit">
                        Cancel
                    </Button>
                    <Button variant="contained" onClick={handleConfirmPassDays}>
                        Pass Days
                    </Button>
                </Box>
            </Paper>
        </Modal>
    );
};

export default PassTimeModal; 