import { Character } from '../types/Character';


export const CURRENT_SCHEMA_VERSION = 1;

type Migration = (data: Record<string, unknown>) => Record<string, unknown>;


const migrations: Record<number, Migration> = {
  1: (data) => ({
    ...data,
    schemaVersion: 1,
  }),
};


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
