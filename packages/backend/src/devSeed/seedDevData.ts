// WordSmith dev-only seed data — PURE module (no Prisma, no DB, no side effects).
//
// SECURITY: The credentials here are intentional and DEV-ONLY. They are only
// ever written to a local database by `prisma/seed-dev.ts`, which refuses to
// run when NODE_ENV=production and is never wired into the production
// container. Do not import this into production runtime code paths.
//
// This module holds the deterministic account roster, character/loot builders,
// and the hand-rolled ANSI credentials-table renderer so they can be unit
// tested without a database.
import type { CharacterSpeciesName } from '@wordsmith/shared';

/** Shared password for every seeded dev account. Passes the auth password policy. */
export const TEST_PASSWORD = 'TestPass123!';

/** Fixed, greppable invite code so the seeded party upserts idempotently. */
export const PARTY_INVITE_CODE = 'DEV-SEED-PARTY';

/** Stable name for the seeded party. */
export const PARTY_NAME = 'Dev Seed Party';

export interface SeedAccount {
  email: string;
  displayName: string;
  /** Role this account's primary character takes in the seeded party. */
  partyRole: 'admin' | 'standard';
}

/** The five deterministic dev accounts. `test@test.test` is the main account. */
export const TEST_ACCOUNTS: readonly SeedAccount[] = [
  { email: 'test@test.test', displayName: 'test', partyRole: 'admin' },
  { email: 'test2@test.test', displayName: 'test2', partyRole: 'standard' },
  { email: 'test3@test.test', displayName: 'test3', partyRole: 'standard' },
  { email: 'test4@test.test', displayName: 'test4', partyRole: 'standard' },
  { email: 'test5@test.test', displayName: 'test5', partyRole: 'standard' },
] as const;

/** Minimal special combat ability shape used by the seed. */
export interface SeedAbility {
  id: string;
  name: string;
  primaryCategory: 'damage' | 'effect' | 'movement';
  damageBase: string;
  damageType: string;
  totalCost: number;
}

/** Minimal inventory item shape used by the seed. */
export interface SeedItem {
  name: string;
  carrying: boolean;
  description?: string;
  count?: number;
  rarity?: string;
  weight?: number;
}

/**
 * Scalar + JSON character fields the seed writer injects (minus `userId`).
 * JSON columns are left `null` when a character should keep schema defaults.
 */
export interface SeedCharacterInput {
  name: string;
  species: CharacterSpeciesName;
  level: number;
  xp: number;
  growth: number;
  growthGain: number;
  age: number;
  maxHealth: number;
  currentHealth: number;
  maxStamina: number;
  currentStamina: number;
  defense: number;
  regenerationRate: number;
  speed: number;
  shield: boolean;
  words: string[];
  wordsNum: number;
  credits: number;
  specialCombatAbilities: SeedAbility[] | null;
  inventory: SeedItem[] | null;
}

/** Loot descriptor; `heldByPrimary` maps to the primary character at write time. */
export interface SeedLootInput {
  name: string;
  description?: string;
  quantity: number;
  heldByPrimary: boolean;
}

const ability = (
  id: string,
  name: string,
  damageBase: string,
  damageType: string,
  totalCost: number,
): SeedAbility => ({ id, name, primaryCategory: 'damage', damageBase, damageType, totalCost });

/**
 * Primary character for the main account: Human L6 with rules-plausible stats
 * (Human base 13/5/1/10/40, growthGain 7), populated words, abilities, and gear.
 */
export function buildPrimaryCharacter(): SeedCharacterInput {
  return {
    name: 'Vera Dawnbrook',
    species: 'Human',
    level: 6,
    xp: 0,
    growth: 0,
    growthGain: 7,
    age: 29,
    maxHealth: 25,
    currentHealth: 25,
    maxStamina: 11,
    currentStamina: 11,
    defense: 48,
    regenerationRate: 3,
    speed: 12,
    shield: true,
    words: ['Ignite', 'Barrier', 'Mend', 'Rally', 'Pierce'],
    wordsNum: 13,
    credits: 320,
    specialCombatAbilities: [
      ability('vera-firebolt', 'Firebolt', '2d6', 'Fire', 3),
      ability('vera-smite', 'Radiant Smite', '2d8+2', 'Holy', 4),
      ability('vera-guard', 'Guardian Strike', '1d10', 'Normal', 2),
    ],
    inventory: [
      { name: 'Steel Longsword', carrying: true, count: 1, rarity: 'common', weight: 3 },
      { name: 'Tower Shield', carrying: true, count: 1, rarity: 'uncommon', weight: 6 },
      { name: 'Healing Draught', carrying: true, count: 3, rarity: 'common', weight: 1 },
      { name: 'Traveler’s Cloak', carrying: true, count: 1, rarity: 'common', weight: 2 },
    ],
  };
}

/** Secondary character for the main account: mostly-blank L1 stub. */
export function buildSecondaryCharacter(): SeedCharacterInput {
  return {
    name: 'Understudy',
    species: 'Changeling',
    level: 1,
    xp: 0,
    growth: 0,
    growthGain: 0,
    age: 0,
    maxHealth: 0,
    currentHealth: 0,
    maxStamina: 0,
    currentStamina: 0,
    defense: 0,
    regenerationRate: 0,
    speed: 0,
    shield: false,
    words: [],
    wordsNum: 0,
    credits: 0,
    specialCombatAbilities: null,
    inventory: null,
  };
}

interface OtherSpec {
  name: string;
  species: CharacterSpeciesName;
  level: number;
  growthGain: number;
  age: number;
  maxHealth: number;
  maxStamina: number;
  defense: number;
  regenerationRate: number;
  speed: number;
  shield: boolean;
  words: string[];
  wordsNum: number;
  ability: SeedAbility;
}

// Rules-plausible blocks derived from speciesStartStats.json base stats plus
// (level-1) * growthGain growth spent at species exchange rates, mirroring
// scripts/seed-realistic-stats.mjs methodology.
const OTHER_SPECS: readonly OtherSpec[] = [
  {
    name: 'Lysa Quill',
    species: 'Elf',
    level: 5,
    growthGain: 8,
    age: 96,
    maxHealth: 20,
    maxStamina: 12,
    defense: 55,
    regenerationRate: 3,
    speed: 12,
    shield: false,
    words: ['Hex', 'Volley', 'Haste'],
    wordsNum: 11,
    ability: ability('lysa-volley', 'Arcane Volley', '3d6', 'Magic', 4),
  },
  {
    name: 'Bron Ashveil',
    species: 'Dwarf',
    level: 8,
    growthGain: 8,
    age: 58,
    maxHealth: 30,
    maxStamina: 12,
    defense: 60,
    regenerationRate: 4,
    speed: 12,
    shield: true,
    words: ['Fortify', 'Strike', 'Endure', 'Rally'],
    wordsNum: 17,
    ability: ability('bron-crush', 'Crushing Blow', '2d8', 'Normal', 3),
  },
  {
    name: 'Rhega Clawborn',
    species: 'Beastkin',
    level: 3,
    growthGain: 7,
    age: 21,
    maxHealth: 18,
    maxStamina: 5,
    defense: 45,
    regenerationRate: 2,
    speed: 10,
    shield: false,
    words: ['Pounce', 'Rend'],
    wordsNum: 7,
    ability: ability('rhega-pounce', 'Savage Pounce', '2d6', 'Normal', 2),
  },
  {
    name: 'Myco Sporeweaver',
    species: 'Arcan',
    level: 11,
    growthGain: 8,
    age: 44,
    maxHealth: 39,
    maxStamina: 13,
    defense: 80,
    regenerationRate: 5,
    speed: 14,
    shield: false,
    words: ['Bloom', 'Wither', 'Spore', 'Regrow', 'Entangle'],
    wordsNum: 23,
    ability: ability('myco-bloom', 'Toxic Bloom', '3d8', 'Poison', 5),
  },
];

/** Four single-character accounts, each a distinct species and level. */
export function buildOtherCharacters(): SeedCharacterInput[] {
  return OTHER_SPECS.map((spec) => ({
    name: spec.name,
    species: spec.species,
    level: spec.level,
    xp: 0,
    growth: 0,
    growthGain: spec.growthGain,
    age: spec.age,
    maxHealth: spec.maxHealth,
    currentHealth: spec.maxHealth,
    maxStamina: spec.maxStamina,
    currentStamina: spec.maxStamina,
    defense: spec.defense,
    regenerationRate: spec.regenerationRate,
    speed: spec.speed,
    shield: spec.shield,
    words: spec.words,
    wordsNum: spec.wordsNum,
    credits: spec.level * 25,
    specialCombatAbilities: [spec.ability],
    inventory: null,
  }));
}

/** Party loot; a couple of rows are held by the primary character. */
export function buildPartyLoot(): SeedLootInput[] {
  return [
    { name: 'Ancient Relic Map', description: 'A weathered map hinting at buried treasure.', quantity: 1, heldByPrimary: true },
    { name: 'Bag of Gold Coins', description: 'Shared party funds.', quantity: 250, heldByPrimary: false },
    { name: 'Enchanted Lantern', description: 'Never runs out of oil.', quantity: 1, heldByPrimary: true },
  ];
}

// ── ANSI credentials table ──────────────────────────────────────────────────

const RESET = '\x1b[0m';
const wrap = (code: number) => (s: string): string => `\x1b[${code}m${s}${RESET}`;
const bold = wrap(1);
const cyan = wrap(36);
const green = wrap(32);
const yellow = wrap(33);
const gray = wrap(90);

const pad = (s: string, width: number): string => s + ' '.repeat(Math.max(0, width - [...s].length));

export interface CredentialsRow {
  displayName: string;
  email: string;
}

/**
 * Render a colored, box-drawn credentials table. Column widths are measured on
 * the plain (uncolored) text so ANSI escapes never break alignment. The shared
 * password is printed once, below the table.
 */
export function renderCredentialsTable(rows: CredentialsRow[], sharedPassword: string): string {
  const headers = { displayName: 'Display Name', email: 'Email' } as const;
  const nameWidth = Math.max(headers.displayName.length, ...rows.map((r) => r.displayName.length));
  const emailWidth = Math.max(headers.email.length, ...rows.map((r) => r.email.length));

  const top = gray(`┌─${'─'.repeat(nameWidth)}─┬─${'─'.repeat(emailWidth)}─┐`);
  const sep = gray(`├─${'─'.repeat(nameWidth)}─┼─${'─'.repeat(emailWidth)}─┤`);
  const bottom = gray(`└─${'─'.repeat(nameWidth)}─┴─${'─'.repeat(emailWidth)}─┘`);
  const bar = gray('│');

  const headerRow = `${bar} ${cyan(bold(pad(headers.displayName, nameWidth)))} ${bar} ${cyan(bold(pad(headers.email, emailWidth)))} ${bar}`;
  const dataRows = rows.map(
    (r) => `${bar} ${green(pad(r.displayName, nameWidth))} ${bar} ${green(pad(r.email, emailWidth))} ${bar}`,
  );

  const lines = [
    bold(cyan('WordSmith dev accounts')),
    top,
    headerRow,
    sep,
    ...dataRows,
    bottom,
    `${bold('Password (all accounts):')} ${yellow(bold(sharedPassword))}`,
  ];
  return lines.join('\n');
}
