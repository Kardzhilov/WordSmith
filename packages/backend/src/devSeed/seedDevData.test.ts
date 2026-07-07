import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { CHARACTER_SPECIES } from '@wordsmith/shared';
import {
  TEST_PASSWORD,
  TEST_ACCOUNTS,
  PARTY_INVITE_CODE,
  buildPrimaryCharacter,
  buildSecondaryCharacter,
  buildOtherCharacters,
  buildPartyLoot,
  renderCredentialsTable,
} from './seedDevData.js';

// Mirror of the real password policy in src/routes/auth.ts (not exported there).
// Guards the requirement that the shared dev password stays loginable.
const passwordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(200);

const ESC = String.fromCharCode(27);
const stripAnsi = (s: string): string => s.replace(new RegExp(`${ESC}\\[[0-9;]*m`, 'g'), '');

describe('dev seed roster', () => {
  it('shared password satisfies the real password policy', () => {
    expect(passwordSchema.safeParse(TEST_PASSWORD).success).toBe(true);
    expect(TEST_PASSWORD).toBe('TestPass123!');
  });

  it('has exactly 5 accounts with the exact emails and display names', () => {
    expect(TEST_ACCOUNTS).toHaveLength(5);
    expect(TEST_ACCOUNTS.map((a) => a.email)).toEqual([
      'test@test.test',
      'test2@test.test',
      'test3@test.test',
      'test4@test.test',
      'test5@test.test',
    ]);
    expect(TEST_ACCOUNTS.map((a) => a.displayName)).toEqual([
      'test',
      'test2',
      'test3',
      'test4',
      'test5',
    ]);
  });

  it('marks only the main account as the party admin', () => {
    const admins = TEST_ACCOUNTS.filter((a) => a.partyRole === 'admin');
    expect(admins).toHaveLength(1);
    expect(admins[0].email).toBe('test@test.test');
    expect(
      TEST_ACCOUNTS.filter((a) => a.email !== 'test@test.test').every(
        (a) => a.partyRole === 'standard',
      ),
    ).toBe(true);
  });
});

describe('character builders', () => {
  it('builds a fully-fleshed primary character', () => {
    const c = buildPrimaryCharacter();
    expect(c.level).toBeGreaterThan(1);
    expect(c.words.length).toBeGreaterThanOrEqual(4);
    expect(c.wordsNum).toBeGreaterThan(0);
    expect(Array.isArray(c.specialCombatAbilities)).toBe(true);
    expect(c.specialCombatAbilities?.length ?? 0).toBeGreaterThanOrEqual(2);
    expect(Array.isArray(c.inventory)).toBe(true);
    expect(c.inventory?.length ?? 0).toBeGreaterThanOrEqual(1);
    expect(c.maxHealth).toBeGreaterThan(0);
    expect(c.defense).toBeGreaterThan(0);
    expect(CHARACTER_SPECIES).toContain(c.species);
  });

  it('builds a mostly-blank secondary character', () => {
    const c = buildSecondaryCharacter();
    expect(c.level).toBe(1);
    expect(c.words).toEqual([]);
    expect(c.specialCombatAbilities == null).toBe(true);
    expect(c.inventory == null).toBe(true);
    expect(CHARACTER_SPECIES).toContain(c.species);
  });

  it('builds 4 other characters with distinct species and distinct levels', () => {
    const others = buildOtherCharacters();
    expect(others).toHaveLength(4);
    const species = others.map((c) => c.species);
    const levels = others.map((c) => c.level);
    expect(new Set(species).size).toBe(4);
    expect(new Set(levels).size).toBe(4);
    expect(species.every((s) => CHARACTER_SPECIES.includes(s))).toBe(true);
  });

  it('builds party loot descriptors', () => {
    const loot = buildPartyLoot();
    expect(loot.length).toBeGreaterThanOrEqual(1);
    expect(loot.every((l) => typeof l.name === 'string' && l.name.length > 0)).toBe(true);
  });
});

describe('renderCredentialsTable', () => {
  const rows = TEST_ACCOUNTS.map((a) => ({ displayName: a.displayName, email: a.email }));
  const table = renderCredentialsTable(rows, TEST_PASSWORD);

  it('contains every display name and email', () => {
    for (const r of rows) {
      expect(table).toContain(r.displayName);
      expect(table).toContain(r.email);
    }
  });

  it('contains the shared password exactly once', () => {
    const occurrences = stripAnsi(table).split(TEST_PASSWORD).length - 1;
    expect(occurrences).toBe(1);
  });

  it('emits ANSI color codes including a reset', () => {
    expect(table).toContain('\x1b[0m');
  });

  it('aligns all bordered rows to an equal visible width', () => {
    const boxLines = stripAnsi(table)
      .split('\n')
      .filter((line) => /[┌├└│]/.test(line));
    expect(boxLines.length).toBeGreaterThan(0);
    const widths = new Set(boxLines.map((line) => [...line].length));
    expect(widths.size).toBe(1);
  });

  it('uses the fixed dev invite code constant', () => {
    expect(PARTY_INVITE_CODE).toBe('DEV-SEED-PARTY');
  });
});
