import { Character } from '../types/Character';

/**
 * Current schema version. Bump this whenever the Character shape changes
 * and add a corresponding migration step below.
 */
export const CURRENT_SCHEMA_VERSION = 1;

type Migration = (data: Record<string, unknown>) => Record<string, unknown>;

/**
 * Registry of migrations keyed by the version they produce.
 * Each function receives the raw data and returns the upgraded shape.
 */
const migrations: Record<number, Migration> = {
  // Version 1: initial schema — adds schemaVersion field
  1: (data) => ({
    ...data,
    schemaVersion: 1,
  }),
};

/**
 * Run all necessary migrations on raw character JSON loaded from storage.
 *
 * Characters saved before schema versioning will have `schemaVersion === undefined`,
 * which is treated as version 0.
 */
export const migrateCharacter = (data: unknown): Character => {
  if (typeof data !== 'object' || data === null) {
    throw new Error('Invalid character data: expected an object');
  }

  let current = data as Record<string, unknown>;
  let version = typeof current.schemaVersion === 'number' ? current.schemaVersion : 0;

  while (version < CURRENT_SCHEMA_VERSION) {
    const nextVersion = version + 1;
    const migrate = migrations[nextVersion];
    if (!migrate) {
      throw new Error(`Missing migration for schema version ${nextVersion}`);
    }
    current = migrate(current);
    version = nextVersion;
  }

  return current as unknown as Character;
};
