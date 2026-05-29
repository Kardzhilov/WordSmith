import React from 'react';
import { Alert, AlertTitle, Typography } from '@mui/material';
import type { CharacterReviewRequest } from '@wordsmith/shared';

interface ReviewNoteFieldProps {
  review: CharacterReviewRequest | undefined;
}

/**
 * Inline note field shown next to a reviewable item. Renders the player's
 * own note while a review is pending and the GM's feedback when changes
 * have been requested. Renders nothing when there is no review or no note.
 */
const ReviewNoteField: React.FC<ReviewNoteFieldProps> = ({ review }) => {
  if (!review) return null;
  if (review.status === 'PENDING' && review.playerNote) {
    return (
      <Alert severity="info" variant="outlined" sx={{ mt: 1 }} data-testid="review-note-player">
        <AlertTitle sx={{ mb: 0.5, fontSize: '0.85rem' }}>Your note to the GM</AlertTitle>
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{review.playerNote}</Typography>
      </Alert>
    );
  }
  if (review.status === 'CHANGES_REQUESTED' && review.gmNote) {
    return (
      <Alert severity="warning" variant="outlined" sx={{ mt: 1 }} data-testid="review-note-gm">
        <AlertTitle sx={{ mb: 0.5, fontSize: '0.85rem' }}>GM requested changes</AlertTitle>
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{review.gmNote}</Typography>
      </Alert>
    );
  }
  return null;
};

export default ReviewNoteField;
