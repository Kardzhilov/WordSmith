import React from 'react';
import {
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    Typography
} from '@mui/material';

interface ConfirmDeleteSkillModalProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    skillName?: string;
}

const ConfirmDeleteSkillModal: React.FC<ConfirmDeleteSkillModalProps> = ({ open, onClose, onConfirm, skillName }) => {
    return (
        <Dialog open={open} onClose={onClose}>
            <DialogTitle>
                <Typography variant="h6">Confirm Skill Deletion</Typography>
            </DialogTitle>
            <DialogContent>
                <DialogContentText>
                    Are you sure you want to delete the skill "<strong>{skillName || 'this skill'}</strong>"?
                    This action cannot be undone.
                </DialogContentText>
            </DialogContent>
            <DialogActions sx={{ p: 2 }}>
                <Button onClick={onClose} color="inherit">
                    Cancel
                </Button>
                <Button onClick={() => {
                    onConfirm();
                    onClose();
                }} color="error" variant="contained">
                    Delete Skill
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default ConfirmDeleteSkillModal; 