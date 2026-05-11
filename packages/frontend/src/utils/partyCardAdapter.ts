import type { Party, PartyMember } from '../types/Party';
import type { Character } from '../types/Character';
import type { SharedStats } from '../types/SharedStats';
import type { PartyCardProps, PartyCardMember, PersonalCardData } from '../components/PartyCardComponents/PartyCard';
import type { Rank } from '../components/PartyCardComponents/rankConfig';
import { calculateFinalStats } from './characterStatsUtils';

/**
 * Build a minimal SharedStats stub from the species/level stored on a PartyMember.
 * Used when the member doesn't have full linkedStats from the GM sharing system.
 */
const buildMinimalStats = (m: PartyMember): SharedStats | null => {
  if (!m.species && m.level == null) return null;

  return {
    version: '1.0',
    lastUpdated: m.joinedAt,
    characterId: m.id,
    characterName: m.name,
    species: m.species ?? '???',
    level: m.level ?? 0,
    xp: 0,
    stats: {
      health: { current: 0, max: 0 },
      stamina: { current: 0, max: 0 },
      defence: 0,
      regen: 0,
      speed: 0,
    },
    words: [],
  };
};

/**
 * Map a live Party + the logged-in Character into the props that
 * the presentational PartyCard component expects.
 */
export const buildPartyCardProps = (
  party: Party,
  character: Character,
): Omit<PartyCardProps, 'isFlipped' | 'onFlip' | 'orientation'> => {
  const members: PartyCardMember[] = party.members.map((m) => ({
    id: m.id,
    name: m.name,
    joinedAt: m.joinedAt,
    linkedStats: m.linkedStats ?? buildMinimalStats(m),
  }));

  const personalCard = buildPersonalCard(character);

  return {
    name: party.name,
    rank: party.rank as Rank,
    credits: party.credits,
    members,
    questsCompleted: party.questsCompleted ?? 0,
    createdAt: party.createdAt,
    description: party.description || undefined,
    createdBy: party.members.find((m) => m.owner === party.createdBy)?.name || undefined,
    rankProgress: (party.questsCompleted ?? 0) + (party.rankProgress ?? 0),
    personalCard,
  };
};

/**
 * Build the PersonalCardData (back face) from the current character.
 */
const buildPersonalCard = (character: Character): PersonalCardData => {
  const finalStats = calculateFinalStats(character);

  return {
    name: character.name,
    species: character.species,
    level: character.level,
    health: { current: character.currentHealth, max: finalStats.maxHealth },
    stamina: { current: character.currentStamina, max: finalStats.maxStamina },
    defence: finalStats.defense,
    regen: finalStats.regenerationRate,
    speed: finalStats.speed,
    wordsKnown: (character.words ?? []).filter((w) => w.trim() !== ''),
    credits: character.credits ?? 0,
    channelingStone: character.channelingStone ?? 'None',
    learnedSkills: (character.learnedSkills ?? []).map((s) => s.name),
    portraitFileId: character.portraitFileId,
  };
};
