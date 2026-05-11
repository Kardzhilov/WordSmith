import React from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';

interface InitiativeResult {
  name: string;
  roll: number;
  bonus: number;
  total: number;
}

interface InitiativeResultsDialogProps {
  open: boolean;
  results: InitiativeResult[] | null;
  diceType: 'd20' | 'd100';
  onClose: () => void;
}

export const InitiativeResultsDialog: React.FC<InitiativeResultsDialogProps> = ({
  open,
  results,
  diceType,
  onClose,
}) => {
  if (!results || results.length === 0) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Initiative Results</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Rolled {diceType} for {results.length} participant{results.length !== 1 ? 's' : ''}
        </Typography>
        {results.map((result, index) => (
          <Box
            key={index}
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              py: 0.75,
              borderBottom: index < results.length - 1 ? '1px solid' : 'none',
              borderBottomColor: 'divider',
            }}
          >
            <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
              {result.name}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Chip label={result.roll} size="small" variant="outlined" />
              {result.bonus !== 0 && (
                <Typography variant="caption" color="text.secondary">
                  {result.bonus > 0 ? '+' : ''}{result.bonus}
                </Typography>
              )}
              <Typography variant="body2" sx={{ fontWeight: 'bold', ml: 0.5, minWidth: 24, textAlign: 'right' }}>
                = {result.total}
              </Typography>
            </Box>
          </Box>
        ))}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} variant="contained">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};
