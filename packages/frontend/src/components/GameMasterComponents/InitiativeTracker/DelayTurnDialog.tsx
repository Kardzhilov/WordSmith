/**
 * DelayTurnDialog Component
 * 
 * Dialog for selecting where to delay the current participant's turn
 * Shows list of other active participants to insert before/after
 */

import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  List,
  ListItemButton,
  ListItemText,
  RadioGroup,
  FormControlLabel,
  Radio,
  Box,
  Typography
} from '@mui/material';
import { InitiativeEntry } from '../../../types/Combat';

interface DelayTurnDialogProps {
  open: boolean;
  currentParticipant: InitiativeEntry | null;
  otherParticipants: InitiativeEntry[]; // Other active participants
  onClose: () => void;
  onDelay: (targetParticipantId: string, insertBefore: boolean) => void;
}

export const DelayTurnDialog: React.FC<DelayTurnDialogProps> = ({
  open,
  currentParticipant,
  otherParticipants,
  onClose,
  onDelay
}) => {
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [insertPosition, setInsertPosition] = useState<'before' | 'after'>('after');

  const handleDelay = () => {
    if (selectedTargetId) {
      onDelay(selectedTargetId, insertPosition === 'before');
      handleClose();
    }
  };

  const handleClose = () => {
    setSelectedTargetId(null);
    setInsertPosition('after');
    onClose();
  };

  if (!currentParticipant) {
    return null;
  }

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        Delay Turn for {currentParticipant.name}
      </DialogTitle>
      
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Select another participant to position yourself relative to. This delay will only last for this round.
        </Typography>

        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" gutterBottom>
            Position:
          </Typography>
          <RadioGroup
            value={insertPosition}
            onChange={(e) => setInsertPosition(e.target.value as 'before' | 'after')}
            row
          >
            <FormControlLabel
              value="before"
              control={<Radio />}
              label="Move before selected participant"
            />
            <FormControlLabel
              value="after"
              control={<Radio />}
              label="Move after selected participant"
            />
          </RadioGroup>
        </Box>

        <Typography variant="subtitle2" gutterBottom>
          Select Target Participant:
        </Typography>
        
        <List sx={{ border: 1, borderColor: 'divider', borderRadius: 1, maxHeight: 300, overflow: 'auto' }}>
          {otherParticipants.length === 0 ? (
            <Box sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                No other participants to delay relative to
              </Typography>
            </Box>
          ) : (
            otherParticipants.map((participant) => {
              const isSelected = selectedTargetId === participant.id;
              return (
                <ListItemButton
                  key={participant.id}
                  selected={isSelected}
                  onClick={() => setSelectedTargetId(participant.id)}
                  sx={{
                    backgroundColor: isSelected ? 'action.selected' : 'transparent',
                    borderLeft: isSelected ? 4 : 0,
                    borderColor: 'primary.main',
                    '&:hover': {
                      backgroundColor: isSelected ? 'action.selected' : 'action.hover'
                    }
                  }}
                >
                  <ListItemText
                    primary={participant.name}
                    secondary={`Initiative: ${participant.initiative}`}
                    slotProps={{
                      primary: {
                        sx: { fontWeight: isSelected ? 'bold' : 'normal' }
                      }
                    }}
                  />
                </ListItemButton>
              );
            })
          
          )}
        </List>
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} color="inherit">
          Cancel
        </Button>
        <Button
          onClick={handleDelay}
          variant="contained"
          disabled={!selectedTargetId}
        >
          Delay Turn
        </Button>
      </DialogActions>
    </Dialog>
  );
};
