import React, { useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from '@mui/material';
import type { Character } from '../../types/Character';
import type { CharacterReviewRequest, ReviewItemType } from '@wordsmith/shared';
import { apiRequest } from '../../services/apiClient';
import logger from '../../utils/logger';

interface RequestReviewButtonProps {
  character: Character;
  itemType: ReviewItemType;
  itemKey: string | undefined;
  /** Apply the freshly-returned review array back into the character state. */
  onReviewsUpdated?: (reviews: CharacterReviewRequest[]) => void;
  size?: 'small' | 'medium';
}

/**
 * Player-side button that lets the owner explicitly ask the GM to review an
 * item (special combat ability, word preset, or learned skill) and attach an
 * optional note. Sends a PUT with `reviewNotes` so the backend upserts a
 * PENDING review request without changing item data.
 */
const RequestReviewButton: React.FC<RequestReviewButtonProps> = ({
  character,
  itemType,
  itemKey,
  onReviewsUpdated,
  size = 'small',
}) => {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  if (!itemKey || !character.id) return null;

  const handleSubmit = async () => {
    if (!character.id || !itemKey) return;
    setBusy(true);
    try {
      const updated = await apiRequest<Character>(`/characters/${character.id}`, {
        method: 'PUT',
        body: {
          reviewNotes: [{ itemType, itemKey, note: note.trim() }],
        },
      });
      if (updated.reviewRequests && onReviewsUpdated) {
        onReviewsUpdated(updated.reviewRequests);
      }
      setOpen(false);
      setNote('');
    } catch (err) {
      logger.error('Failed to request review:', err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        size={size}
        variant="outlined"
        color="info"
        onClick={() => setOpen(true)}
        data-testid={`request-review-${itemKey}`}
      >
        Request review
      </Button>
      <Dialog open={open} onClose={() => !busy && setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Request GM review</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Add a note for the GM (optional).
          </Typography>
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            label="Your note"
            value={note}
            onChange={e => setNote(e.target.value)}
            disabled={busy}
            slotProps={{ htmlInput: { maxLength: 2000 } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setOpen(false); setNote(''); }} disabled={busy}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={busy} data-testid="request-review-submit">
            Send
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default RequestReviewButton;
