import type { GmCharacterProfile } from '@wordsmith/shared';
import type { InitiativeEntry, StartCombatParticipant } from '../../types/Combat';
import { resolveCharacterCombatantStats } from '../encounterBuilder/characterStats';
import { initializeMonsterRestValues } from '../../utils/monsterUtils';

export interface BuildStartCombatEntriesOptions {
  /** Loader for a GM character profile (e.g. `/gm/people/character-profile/:id`). */
  fetchProfile: (characterId: string) => Promise<GmCharacterProfile>;
  /** Deterministic id generator (override in tests). */
  idFactory?: () => string;
}

let counter = 0;
const defaultIdFactory = (): string => {
  counter += 1;
  return `sc-${Date.now()}-${counter}`;
};

/**
 * Maps the unified Start-Combat payload (architecture C1) into tracker `InitiativeEntry[]`.
 * Monsters expand by quantity; characters hydrate combat stats via the shared adapter (C2),
 * reusing `linkedStats` when present and otherwise loading the GM profile. Every entry carries the
 * `team`/`teamLabel` so team membership survives into the persisted combat session (C3).
 */
export async function buildStartCombatEntries(
  participants: StartCombatParticipant[],
  { fetchProfile, idFactory = defaultIdFactory }: BuildStartCombatEntriesOptions,
): Promise<InitiativeEntry[]> {
  const entries: InitiativeEntry[] = [];

  for (const participant of participants) {
    if (participant.kind === 'monster') {
      const { monster, quantity, team, teamLabel } = participant;
      const restValues = initializeMonsterRestValues(monster.restCheck || 10);
      for (let i = 0; i < quantity; i += 1) {
        entries.push({
          id: idFactory(),
          name: monster.name,
          type: 'monster',
          initiative: 0,
          isDown: false,
          team,
          teamLabel,
          monsterId: `${monster._rank}-${monster.name}`,
          monsterData: {
            health: monster.health,
            defense: monster.defense,
            rank: monster._rank,
            maxHealth: monster.health,
            currentHealth: monster.health,
            ...restValues,
          },
        });
      }
      continue;
    }

    const linkedStats = await resolveCharacterCombatantStats({
      characterId: participant.characterId,
      linkedStats: participant.linkedStats,
      fetchProfile,
    });
    entries.push({
      id: idFactory(),
      name: participant.name,
      type: 'character',
      initiative: 0,
      isDown: false,
      team: participant.team,
      teamLabel: participant.teamLabel,
      characterId: participant.characterId,
      linkedStats,
      shareFileId: participant.shareFileId,
      lastFetched: participant.lastFetched,
    });
  }

  return entries;
}
