import type { CharacterReviewRequest, ReviewItemType } from '@wordsmith/shared';

/** Find the review request for a specific item type/key, if any. */
export function getReviewFor(
  reviews: CharacterReviewRequest[] | undefined,
  itemType: ReviewItemType,
  itemKey: string | undefined,
): CharacterReviewRequest | undefined {
  if (!reviews || !itemKey) return undefined;
  return reviews.find(r => r.itemType === itemType && r.itemKey === itemKey);
}

/** Count reviews that the player should still act on or be aware of (non-APPROVED). */
export function getOutstandingReviewCount(reviews: CharacterReviewRequest[] | undefined): number {
  if (!reviews) return 0;
  return reviews.filter(r => r.status !== 'APPROVED').length;
}

/** Count of GM-feedback reviews (CHANGES_REQUESTED) that need the player's attention. */
export function getChangesRequestedCount(reviews: CharacterReviewRequest[] | undefined): number {
  if (!reviews) return 0;
  return reviews.filter(r => r.status === 'CHANGES_REQUESTED').length;
}
