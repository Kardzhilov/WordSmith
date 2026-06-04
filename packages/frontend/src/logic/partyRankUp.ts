import { Party } from '../types/Party';
import { RANK_ORDER } from '../components/PartyCardComponents/rankConfig';

type PartyRank = Party['rank'];


export const rankUpParty = (party: Party): Party => {
  const currentIndex = RANK_ORDER.indexOf(party.rank as PartyRank);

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
