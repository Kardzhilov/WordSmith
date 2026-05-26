import { Party } from '../types/Party';
import { questAwardsPoints } from './utils/partyRankUtils';

/**
 * Current party schema version. Bump this whenever the Party shape changes
 * and add a corresponding migration step below.
 */
export const CURRENT_PARTY_SCHEMA_VERSION = 3;

type Migration = (data: Record<string, unknown>) => Record<string, unknown>;

/**
 * Registry of migrations keyed by the version they produce.
 * Each function receives the raw data and returns the upgraded shape.
 */
const migrations: Record<number, Migration> = {
  // Version 1: initial versioned schema
  //  - adds schemaVersion field
  //  - adds questsCompleted (derived from existing completed quests)
  //  - adds rankProgress (defaults to 0)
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

  // Version 2: adds species + level to each member entry
  //  - existing members get undefined species/level (will be populated via on-load sync)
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

  // Version 3: adds points field to each quest (defaults to 1)
  //  - recalculates questsCompleted as sum of points from eligible completed quests
  //  - only quests at party rank or one tier above count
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

/**
 * Run all necessary migrations on raw party JSON loaded from storage.
 *
 * Parties saved before schema versioning will have `schemaVersion === undefined`,
 * which is treated as version 0.
 */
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
