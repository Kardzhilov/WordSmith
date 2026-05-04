import { useState, useCallback } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import type { DiceRollRequest, DiceRollResult } from '../../types/DiceRoll';
import { parseDice, rollDiceDetailed } from '../../utils/diceUtils';

interface DiceRollDialogProps {
  open: boolean;
  request: DiceRollRequest | null;
  onResult: (result: DiceRollResult) => void;
  onClose: () => void;
}

const DiceRollDialog: React.FC<DiceRollDialogProps> = ({
  open,
  request,
  onResult,
  onClose,
}) => {
  const [extraDiceStr, setExtraDiceStr] = useState('');
  const [flatBonusStr, setFlatBonusStr] = useState('');

  const extraDice = extraDiceStr === '' || extraDiceStr === '-' ? 0 : parseInt(extraDiceStr, 10) || 0;
  const flatBonus = flatBonusStr === '' || flatBonusStr === '-' ? 0 : parseInt(flatBonusStr, 10) || 0;

  const handleEnter = useCallback(() => {
    const prefillExtra = request?.prefilledExtraDice ?? 0;
    const prefillMod = request?.prefilledModifier ?? 0;
    setExtraDiceStr(prefillExtra === 0 ? '' : String(prefillExtra));
    setFlatBonusStr(prefillMod === 0 ? '' : String(prefillMod));
  }, [request]);

  const parsed = request ? parseDice(request.expression) : null;
  const hasDice = parsed !== null && parsed.sides > 0;
  const effectiveDiceCount = hasDice ? Math.max(0, parsed.count + extraDice) : 0;

  const handleRoll = useCallback(() => {
    if (!request) return;
    const result = rollDiceDetailed(request.expression, request.label, extraDice, flatBonus);
    if (result) {
      onResult(result);
    }
    onClose();
  }, [request, extraDice, flatBonus, onResult, onClose]);

  if (!request) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{ transition: { onEnter: handleEnter } }}
    >
      <DialogTitle>Roll Dice</DialogTitle>
      <DialogContent>
        <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 1 }}>
          {request.label}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Base: {request.expression}
          {parsed && parsed.modifier !== 0 && ` (includes ${parsed.modifier > 0 ? '+' : ''}${parsed.modifier} modifier)`}
        </Typography>

        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          {hasDice && (
            <TextField
              size="small"
              type="number"
              label="Extra Dice"
              value={extraDiceStr}
              onChange={(e) => setExtraDiceStr(e.target.value)}
              placeholder="0"
              slotProps={{ htmlInput: { min: -parsed.count, max: 50 } }}
              helperText={`Total: ${effectiveDiceCount}d${parsed.sides}`}
              sx={{ flex: '1 1 45%' }}
            />
          )}
          <TextField
            size="small"
            type="number"
            label="Flat Bonus / Penalty"
            value={flatBonusStr}
            onChange={(e) => setFlatBonusStr(e.target.value)}
            placeholder="0"
            slotProps={{ htmlInput: { min: -999, max: 999 } }}
            helperText={flatBonus > 0 ? `+${flatBonus} to result` : flatBonus < 0 ? `${flatBonus} to result` : 'No adjustment'}
            sx={{ flex: '1 1 45%' }}
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleRoll} variant="contained" aria-label={`Roll ${request.label}`}>
          Roll
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DiceRollDialog;
