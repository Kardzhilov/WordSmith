import { describe, it, expect } from 'vitest';
import {
  getReviewFor,
  getOutstandingReviewCount,
  getChangesRequestedCount,
} from './reviews';
import type { CharacterReviewRequest } from '@wordsmith/shared';

const mkReview = (
  partial: Partial<CharacterReviewRequest> = {},
): CharacterReviewRequest => ({
  id: 'r1',
  characterId: 'c1',
  itemType: 'SPECIAL_COMBAT_ABILITY',
  itemKey: 'k1',
  itemSnapshot: {},
  status: 'PENDING',
  playerNote: null,
  gmNote: null,
  reviewedById: null,
  reviewedAt: null,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  ...partial,
});

describe('getReviewFor', () => {
  it('returns undefined for missing reviews or missing itemKey', () => {
    expect(getReviewFor(undefined, 'WORD_PRESET', 'k1')).toBeUndefined();
    expect(getReviewFor([mkReview()], 'SPECIAL_COMBAT_ABILITY', undefined)).toBeUndefined();
  });
  it('returns the matching review by itemType + itemKey', () => {
    const a = mkReview({ id: 'a', itemType: 'SPECIAL_COMBAT_ABILITY', itemKey: 'k1' });
    const b = mkReview({ id: 'b', itemType: 'WORD_PRESET', itemKey: 'k2' });
    expect(getReviewFor([a, b], 'WORD_PRESET', 'k2')).toBe(b);
  });
  it('returns undefined when no review matches', () => {
    expect(
      getReviewFor([mkReview({ itemKey: 'k1' })], 'SPECIAL_COMBAT_ABILITY', 'k2'),
    ).toBeUndefined();
  });
});

describe('getOutstandingReviewCount', () => {
  it('returns 0 for undefined reviews', () => {
    expect(getOutstandingReviewCount(undefined)).toBe(0);
  });
  it('counts every non-APPROVED status', () => {
    const reviews = [
      mkReview({ id: '1', status: 'APPROVED' }),
      mkReview({ id: '2', status: 'PENDING' }),
      mkReview({ id: '3', status: 'CHANGES_REQUESTED' }),
      mkReview({ id: '4', status: 'PENDING' }),
    ];
    expect(getOutstandingReviewCount(reviews)).toBe(3);
  });
});

describe('getChangesRequestedCount', () => {
  it('returns 0 for undefined reviews', () => {
    expect(getChangesRequestedCount(undefined)).toBe(0);
  });
  it('counts only CHANGES_REQUESTED', () => {
    const reviews = [
      mkReview({ id: '1', status: 'APPROVED' }),
      mkReview({ id: '2', status: 'PENDING' }),
      mkReview({ id: '3', status: 'CHANGES_REQUESTED' }),
      mkReview({ id: '4', status: 'CHANGES_REQUESTED' }),
    ];
    expect(getChangesRequestedCount(reviews)).toBe(2);
  });
});
