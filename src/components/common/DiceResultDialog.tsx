import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import type { DiceRollResult } from '../../types/DiceRoll';
import { getCriticalStatus, formatRollSummary } from '../../utils/diceUtils';

interface DiceResultDialogProps {
  open: boolean;
  result: DiceRollResult | null;
  onClose: () => void;
}

const DiceResultDialog: React.FC<DiceResultDialogProps> = ({
  open,
  result,
  onClose,
}) => {
  if (!result) return null;

  const critical = getCriticalStatus(result);

  const criticalColor = critical === 'success'
    ? 'success.main'
    : critical === 'failure'
      ? 'error.main'
      : undefined;

  const criticalLabel = critical === 'success'
    ? 'Critical Success!'
    : critical === 'failure'
      ? 'Critical Failure!'
      : null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{result.label}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {formatRollSummary(result)}
        </Typography>

        {/* Individual dice results */}
        {result.rolls.length > 0 && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="caption" color="text.secondary">
              Dice Rolled:
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
              {result.rolls.map((roll, i) => (
                <Chip
                  key={i}
                  label={roll}
                  size="small"
                  variant="outlined"
                  color={
                    roll === result.sides ? 'success'
                      : roll === 1 ? 'error'
                        : 'default'
                  }
                />
              ))}
            </Box>
          </Box>
        )}

        {/* Modifier breakdown */}
        {(result.modifier !== 0 || result.flatBonus !== 0) && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="caption" color="text.secondary">
              Modifiers:
            </Typography>
            <Box sx={{ display: 'flex', gap: 0.5, mt: 0.5 }}>
              {result.modifier !== 0 && (
                <Chip
                  label={`Base: ${result.modifier > 0 ? '+' : ''}${result.modifier}`}
                  size="small"
                  variant="outlined"
                />
              )}
              {result.flatBonus !== 0 && (
                <Chip
                  label={`Bonus: ${result.flatBonus > 0 ? '+' : ''}${result.flatBonus}`}
                  size="small"
                  variant="outlined"
                  color="info"
                />
              )}
            </Box>
          </Box>
        )}

        {result.extraDice !== 0 && (
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
            {result.extraDice > 0 ? `+${result.extraDice}` : result.extraDice} extra dice applied
          </Typography>
        )}

        {/* Total */}
        <Box
          sx={{
            textAlign: 'center',
            py: 2,
            borderRadius: 2,
            bgcolor: criticalColor ? `${criticalColor}` : 'action.hover',
          }}
        >
          {criticalLabel && (
            <Typography
              variant="subtitle2"
              sx={{
                color: critical === 'success' ? 'success.contrastText' : 'error.contrastText',
                mb: 0.5,
              }}
            >
              {criticalLabel}
            </Typography>
          )}
          <Typography
            variant="h3"
            sx={{
              fontWeight: 'bold',
              color: criticalColor
                ? (critical === 'success' ? 'success.contrastText' : 'error.contrastText')
                : 'text.primary',
            }}
          >
            {result.total}
          </Typography>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} variant="contained">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DiceResultDialog;
