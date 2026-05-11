/**
 * Ordered list of party/quest ranks from lowest to highest.
 * Shared constant so both UI and service logic agree on ordering.
 */
const RANK_ORDER = ['F', 'E', 'D', 'C', 'B', 'A', 'S'] as const;

/**
 * Returns true when a quest's rank is eligible to award advancement
 * points for a party at the given rank.
 *
 * Rule: only quests whose rank equals the party rank or is one tier
 * above count toward progression.
 */
export const questAwardsPoints = (
  partyRank: string,
  questRank: string,
): boolean => {
  const pi = RANK_ORDER.indexOf(partyRank as (typeof RANK_ORDER)[number]);
  const qi = RANK_ORDER.indexOf(questRank as (typeof RANK_ORDER)[number]);
  if (pi === -1 || qi === -1) return false;
  return qi === pi || qi === pi + 1;
};
