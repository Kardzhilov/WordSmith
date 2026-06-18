import { describe, it, expect } from 'vitest';
import { questAwardsPoints } from './partyRankUtils';

describe('logic/utils/partyRankUtils.questAwardsPoints', () => {
  it('awards points when quest rank equals party rank', () => {
    expect(questAwardsPoints('F', 'F')).toBe(true);
    expect(questAwardsPoints('S', 'S')).toBe(true);
  });

  it('awards points when quest rank is exactly one above party rank', () => {
    expect(questAwardsPoints('F', 'E')).toBe(true);
    expect(questAwardsPoints('B', 'A')).toBe(true);
  });

  it('refuses points when quest rank is below party rank', () => {
    expect(questAwardsPoints('E', 'F')).toBe(false);
    expect(questAwardsPoints('S', 'A')).toBe(false);
  });

  it('refuses points when quest rank is more than one above party rank', () => {
    expect(questAwardsPoints('F', 'D')).toBe(false);
    expect(questAwardsPoints('F', 'S')).toBe(false);
  });

  it('refuses points for unknown rank strings', () => {
    expect(questAwardsPoints('Z', 'F')).toBe(false);
    expect(questAwardsPoints('F', 'Z')).toBe(false);
    expect(questAwardsPoints('', '')).toBe(false);
  });
});
