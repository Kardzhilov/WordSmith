import React from 'react';
import { Chip, Tooltip } from '@mui/material';
import type { CharacterReviewRequest } from '@wordsmith/shared';

interface ReviewBadgeProps {
  review: CharacterReviewRequest | undefined;
  /** When true, also show a chip for APPROVED items (default: hide). */
  showApproved?: boolean;
  size?: 'small' | 'medium';
}

/**
 * Small status chip for a single GM review request.
 * - PENDING → amber "Pending GM review"
 * - CHANGES_REQUESTED → red "Changes requested" (tooltip shows the GM note)
 * - APPROVED → green "Approved" (hidden by default)
 */
const ReviewBadge: React.FC<ReviewBadgeProps> = ({ review, showApproved = false, size = 'small' }) => {
  if (!review) return null;
  if (review.status === 'APPROVED' && !showApproved) return null;

  if (review.status === 'PENDING') {
    return (
      <Tooltip title="Awaiting GM review">
        <Chip
          label="Pending GM review"
          size={size}
          color="warning"
          variant="outlined"
          data-testid="review-badge-pending"
        />
      </Tooltip>
    );
  }
  if (review.status === 'CHANGES_REQUESTED') {
    return (
      <Tooltip title="GM has requested changes">
        <Chip
          label="Changes requested"
          size={size}
          color="error"
          data-testid="review-badge-changes"
        />
      </Tooltip>
    );
  }
  return (
    <Chip label="Approved" size={size} color="success" variant="outlined" data-testid="review-badge-approved" />
  );
};

export default ReviewBadge;
