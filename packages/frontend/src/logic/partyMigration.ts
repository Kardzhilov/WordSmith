import { Party } from '../types/Party';
import { questAwardsPoints } from './utils/partyRankUtils';


export const CURRENT_PARTY_SCHEMA_VERSION = 3;

type Migration = (data: Record<string, unknown>) => Record<string, unknown>;


const migrations: Record<number, Migration> = {
  1: (data) => {
    const quests = Array.isArray(data.quests) ? data.quests : [];
    const questsCompleted = quests.filter(
      (q: Record<string, unknown>) => q.status === 'completed',
    ).length;

    return {
      ...data,
      schemaVersion: 1,
      questsCompleted,
      rankProgress: 0,
    };
  },

  2: (data) => {
    const members = Array.isArray(data.members) ? data.members : [];
    const updatedMembers = members.map((m: Record<string, unknown>) => ({
      ...m,
      species: m.species ?? undefined,
      level: m.level ?? undefined,
    }));

    return {
      ...data,
      schemaVersion: 2,
      members: updatedMembers,
    };
  },

  3: (data) => {
    const quests = Array.isArray(data.quests) ? data.quests : [];
    const partyRank = typeof data.rank === 'string' ? data.rank : 'F';
    const updatedQuests = quests.map((q: Record<string, unknown>) => ({
      ...q,
      points: typeof q.points === 'number' ? q.points : 1,
    }));

    const questsCompleted = updatedQuests
      .filter((q: Record<string, unknown>) =>
        q.status === 'completed' && questAwardsPoints(partyRank, q.rank as string))
      .reduce((sum: number, q: Record<string, unknown>) => sum + (q.points as number), 0);

    return {
      ...data,
      schemaVersion: 3,
      quests: updatedQuests,
      questsCompleted,
    };
  },
};


export const migrateParty = (data: unknown): Party => {
  if (typeof data !== 'object' || data === null) {
    throw new Error('Invalid party data: expected an object');
  }

  let current = data as Record<string, unknown>;
  let version = typeof current.schemaVersion === 'number' ? current.schemaVersion : 0;

  while (version < CURRENT_PARTY_SCHEMA_VERSION) {
    const nextVersion = version + 1;
    const migrate = migrations[nextVersion];
    if (!migrate) {
      throw new Error(`Missing party migration for schema version ${nextVersion}`);
    }
    current = migrate(current);
    version = nextVersion;
  }

  return current as unknown as Party;
};
