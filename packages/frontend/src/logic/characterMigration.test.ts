import { describe, it, expect } from 'vitest';
import { migrateCharacter, CURRENT_SCHEMA_VERSION } from './characterMigration';

describe('logic/characterMigration.migrateCharacter', () => {
  it('rejects non-object input', () => {
    expect(() => migrateCharacter(null)).toThrow(/expected an object/);
    expect(() => migrateCharacter('a string')).toThrow(/expected an object/);
    expect(() => migrateCharacter(42)).toThrow(/expected an object/);
  });

  it('upgrades data with no schemaVersion to the current version', () => {
    const out = migrateCharacter({ name: 'Hero', species: 'Human' }) as unknown as {
      schemaVersion: number;
      name: string;
    };
    expect(out.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(out.name).toBe('Hero');
  });

  it('is a no-op when schemaVersion already matches', () => {
    const out = migrateCharacter({
      schemaVersion: CURRENT_SCHEMA_VERSION,
      name: 'Hero',
      species: 'Human',
    }) as unknown as { name: string };
    expect(out.name).toBe('Hero');
  });
});
