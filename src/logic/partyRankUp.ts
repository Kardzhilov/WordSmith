import { Party } from '../types/Party';
import { RANK_ORDER } from '../components/PartyCardComponents/rankConfig';

type PartyRank = Party['rank'];

/**
 * Advance the party to the next rank tier.
 *
 * All accumulated advancement points are "spent" on the rank-up,
 * so both questsCompleted and rankProgress reset to 0.
 *
 * Pure function — returns a new Party without mutating the input.
 * No-op if the party is already at S rank.
 */
export const rankUpParty = (party: Party): Party => {
  const currentIndex = RANK_ORDER.indexOf(party.rank as PartyRank);

  // Already at max rank or unknown rank — no-op
  if (currentIndex === -1 || currentIndex >= RANK_ORDER.length - 1) {
    return party;
  }

  return {
    ...party,
    rank: RANK_ORDER[currentIndex + 1] as PartyRank,
    questsCompleted: 0,
    rankProgress: 0,
    updatedAt: new Date().toISOString(),
  };
};
