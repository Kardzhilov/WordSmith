import React from 'react';
import { Alert, AlertTitle, Typography } from '@mui/material';
import type { CharacterReviewRequest } from '@wordsmith/shared';

interface ReviewNoteFieldProps {
  review: CharacterReviewRequest | undefined;
}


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
