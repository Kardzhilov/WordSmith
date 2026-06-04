import type { CharacterReviewRequest, ReviewItemType } from '@wordsmith/shared';


export function getReviewFor(
  reviews: CharacterReviewRequest[] | undefined,
  itemType: ReviewItemType,
  itemKey: string | undefined,
): CharacterReviewRequest | undefined {
  if (!reviews || !itemKey) return undefined;
  return reviews.find(r => r.itemType === itemType && r.itemKey === itemKey);
}


export function getOutstandingReviewCount(reviews: CharacterReviewRequest[] | undefined): number {
  if (!reviews) return 0;
  return reviews.filter(r => r.status !== 'APPROVED').length;
}


export function getChangesRequestedCount(reviews: CharacterReviewRequest[] | undefined): number {
  if (!reviews) return 0;
  return reviews.filter(r => r.status === 'CHANGES_REQUESTED').length;
}
