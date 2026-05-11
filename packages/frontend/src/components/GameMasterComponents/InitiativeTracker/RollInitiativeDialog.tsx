/**
 * RollInitiativeDialog Component
 * 
 * Modal dialog for configuring and rolling initiative
 */

import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  FormControlLabel,
  Checkbox,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Box,
  Typography
} from '@mui/material';
import { InitiativeRollOptions } from '../../../types/Combat';

interface RollInitiativeDialogProps {
  open: boolean;
  options: InitiativeRollOptions;
  onOptionsChange: (options: InitiativeRollOptions) => void;
  onRoll: () => void;
  onClose: () => void;
}

export const RollInitiativeDialog: React.FC<RollInitiativeDialogProps> = ({
  open,
  options,
  onOptionsChange,
  onRoll,
  onClose
}) => {
  const handleRoll = () => {
    onRoll();
    onClose();
  };
  
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Roll Initiative</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Configure initiative roll settings:
        </Typography>
        
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 3 }}>
          {/* Participants Section */}
          <Box sx={{ width: "100%" }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Roll for:
            </Typography>
            <FormControlLabel
              control={
                <Checkbox
                  checked={options.rollForParty}
                  onChange={(e) =>
                    onOptionsChange({ ...options, rollForParty: e.target.checked })
                  }
                />
              }
              label="Party Members"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={options.rollForEnemies}
                  onChange={(e) =>
                    onOptionsChange({ ...options, rollForEnemies: e.target.checked })
                  }
                />
              }
              label="Enemies"
            />
          </Box>

          {/* Dice Type Section */}
          <Box sx={{ flex: "1 1 50%", minWidth: { xs: "100%", sm: "50%" } }}>
            <FormControl fullWidth size="small">
              <InputLabel>Dice Type</InputLabel>
              <Select
                value={options.diceType}
                label="Dice Type"
                onChange={(e) =>
                  onOptionsChange({
                    ...options,
                    diceType: e.target.value as 'd20' | 'd100'
                  })
                }
              >
                <MenuItem value="d20">d20 (1-20)</MenuItem>
                <MenuItem value="d100">d100 (1-100)</MenuItem>
              </Select>
            </FormControl>
          </Box>

          {/* Bonus Section */}
          <Box sx={{ flex: "1 1 50%", minWidth: { xs: "100%", sm: "50%" } }}>
            <TextField
              fullWidth
              size="small"
              type="number"
              label="Initiative Bonus"
              value={options.bonus}
              onChange={(e) =>
                onOptionsChange({
                  ...options,
                  bonus: parseInt(e.target.value) || 0
                })
              }
              slotProps={{ htmlInput: { min: -50, max: 50 } }}
            />
          </Box>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleRoll} variant="contained">
          Roll Initiative
        </Button>
      </DialogActions>
    </Dialog>
  );
};
