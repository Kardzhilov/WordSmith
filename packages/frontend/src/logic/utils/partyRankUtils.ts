
const RANK_ORDER = ['F', 'E', 'D', 'C', 'B', 'A', 'S'] as const;


export const questAwardsPoints = (
  partyRank: string,
  questRank: string,
): boolean => {
  const pi = RANK_ORDER.indexOf(partyRank as (typeof RANK_ORDER)[number]);
  const qi = RANK_ORDER.indexOf(questRank as (typeof RANK_ORDER)[number]);
  if (pi === -1 || qi === -1) return false;
  return qi === pi || qi === pi + 1;
};
