import React, { useState, useEffect } from 'react';
import {
    Box,
    Button,
    Typography,
    TextField,
    Modal,
    Paper,
    Divider
} from '@mui/material';

interface LearnedSkill {
    name: string;
    description: string;
}

interface EditLearnedSkillModalProps {
    open: boolean;
    onClose: () => void;
    onSaveSkill: (name: string, description: string) => void;
    skill: LearnedSkill | null;
}

const EditLearnedSkillModal: React.FC<EditLearnedSkillModalProps> = ({ open, onClose, onSaveSkill, skill }) => {
    const [skillName, setSkillName] = useState<string>('');
    const [skillDescription, setSkillDescription] = useState<string>('');
    const [nameError, setNameError] = useState<string>('');

    // Initialize form fields when skill changes
    useEffect(() => {
        if (skill) {
            setSkillName(skill.name);
            setSkillDescription(skill.description);
            setNameError('');
        }
    }, [skill]);

    const handleSave = () => {
        if (!skillName.trim()) {
            setNameError('Skill name cannot be empty.');
            return;
        }
        setNameError('');
        onSaveSkill(skillName, skillDescription);
        handleCancel(); // Reset form after save
    };

    const handleCancel = () => {
        setSkillName('');
        setSkillDescription('');
        setNameError('');
        onClose();
    };

    return (
        <Modal open={open} onClose={handleCancel}>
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
                        Edit Learned Skill
                    </Typography>
                </Box>
                <Box sx={{ p: 3, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <TextField
                        label="Skill Name"
                        value={skillName}
                        onChange={(e) => {
                            setSkillName(e.target.value);
                            if (e.target.value.trim()) setNameError('');
                        }}
                        error={!!nameError}
                        helperText={nameError}
                        fullWidth
                        required
                        autoFocus
                    />
                    <TextField
                        label="Skill Description"
                        value={skillDescription}
                        onChange={(e) => setSkillDescription(e.target.value)}
                        multiline
                        rows={4}
                        fullWidth
                    />
                </Box>
                <Divider />
                <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                    <Button onClick={handleCancel} color="inherit">
                        Cancel
                    </Button>
                    <Button variant="contained" onClick={handleSave}>
                        Save Changes
                    </Button>
                </Box>
            </Paper>
        </Modal>
    );
};

export default EditLearnedSkillModal;