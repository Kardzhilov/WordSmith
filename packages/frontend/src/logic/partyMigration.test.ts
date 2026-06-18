import { describe, it, expect } from 'vitest';
import { migrateParty, CURRENT_PARTY_SCHEMA_VERSION } from './partyMigration';

describe('logic/partyMigration.migrateParty', () => {
  it('rejects non-object input', () => {
    expect(() => migrateParty(null)).toThrow(/expected an object/);
    expect(() => migrateParty(7)).toThrow(/expected an object/);
  });

  it('upgrades pre-v1 data through all migrations to the current schema version', () => {
    const out = migrateParty({
      name: 'Alpha',
      rank: 'F',
      quests: [
        { id: '1', status: 'completed' },
        { id: '2', status: 'active' },
        { id: '3', status: 'completed' },
      ],
      members: [],
    }) as unknown as { schemaVersion: number; questsCompleted: number; rankProgress: number };
    expect(out.schemaVersion).toBe(CURRENT_PARTY_SCHEMA_VERSION);
    expect(out.rankProgress).toBe(0);
    expect(out.questsCompleted).toBe(0);
  });

  it('v3 sums points only for completed quests within +0 or +1 rank of party', () => {
    const out = migrateParty({
      schemaVersion: 2,
      rank: 'F',
      quests: [
        { id: '1', status: 'completed', rank: 'F', points: 2 },
        { id: '2', status: 'completed', rank: 'E', points: 3 },
        { id: '3', status: 'completed', rank: 'D', points: 99 },
        { id: '4', status: 'active', rank: 'F', points: 5 },
      ],
      members: [],
    }) as unknown as { questsCompleted: number };
    expect(out.questsCompleted).toBe(2 + 3);
  });

  it('v3 defaults missing points to 1', () => {
    const out = migrateParty({
      schemaVersion: 2,
      rank: 'F',
      quests: [{ id: '1', status: 'completed', rank: 'F' }],
      members: [],
    }) as unknown as { questsCompleted: number };
    expect(out.questsCompleted).toBe(1);
  });

  it('is idempotent at the current schema version', () => {
    const out = migrateParty({
      schemaVersion: CURRENT_PARTY_SCHEMA_VERSION,
      rank: 'F',
      quests: [{ id: '1', status: 'completed', rank: 'F', points: 1 }],
      members: [],
      questsCompleted: 1,
    }) as unknown as { questsCompleted: number };
    expect(out.questsCompleted).toBe(1);
  });
});
