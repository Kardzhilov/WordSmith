/**
 * Random monster generator using rank-based configuration data.
 *
 * Reads the rank*.json files from src/data/generation/ and produces
 * Monster objects with randomised stats within the rank's defined ranges.
 * Also loads the corresponding ability table and immunity pool.
 *
 * @module generator
 */

import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Monster, Attack } from '../../src/types/Monster.js';
import type { RankConfig, RankRange } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/** Path to the generation data directory. */
const GENERATION_DIR = resolve(__dirname, '../../src/data/generation');

/** Valid monster ranks. */
const VALID_RANKS = ['F', 'E', 'D', 'C', 'B', 'A', 'S'] as const;
type Rank = typeof VALID_RANKS[number];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Generate a random integer between min and max (inclusive).
 *
 * @param range - Object with min and max values
 * @returns Random integer in [min, max]
 */
function randInt(range: RankRange): number {
  return Math.floor(Math.random() * (range.max - range.min + 1)) + range.min;
}

/**
 * Pick a random element from an array.
 *
 * @param arr - Array to pick from
 * @returns A random element
 */
function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Pick N unique random elements from an array (or all if N >= arr.length).
 *
 * @param arr - Array to pick from
 * @param count - Number of elements to pick
 * @returns Array of picked elements
 */
function pickRandomN<T>(arr: readonly T[], count: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

// ---------------------------------------------------------------------------
// Config loading
// ---------------------------------------------------------------------------

/** Cache for loaded rank configs. */
const rankConfigCache = new Map<string, RankConfig>();

/**
 * Load a rank configuration file.
 *
 * @param rank - The rank letter (F through S)
 * @returns The parsed rank configuration
 * @throws If the rank is invalid or the file can't be loaded
 */
function loadRankConfig(rank: string): RankConfig {
  const normalised = rank.toUpperCase();
  if (!VALID_RANKS.includes(normalised as Rank)) {
    throw new Error(`Invalid rank "${rank}". Must be one of: ${VALID_RANKS.join(', ')}`);
  }

  const cached = rankConfigCache.get(normalised);
  if (cached) return cached;

  const filePath = resolve(GENERATION_DIR, `rank${normalised}.json`);
  const raw = readFileSync(filePath, 'utf-8');
  const config = JSON.parse(raw) as RankConfig;
  rankConfigCache.set(normalised, config);
  return config;
}

/**
 * Load ability names from an ability table file.
 *
 * @param tableName - e.g. "AbilitiesLow", "AbilitiesMid"
 * @returns Array of ability description strings
 */
function loadAbilityTable(tableName: string): string[] {
  const filePath = resolve(GENERATION_DIR, `${tableName}.json`);
  try {
    const raw = readFileSync(filePath, 'utf-8');
    return JSON.parse(raw) as string[];
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

/** Counter for unique naming when generating multiple monsters. */
let generationCounter = 0;

/**
 * Generate a random monster at the specified rank.
 *
 * Stats are randomly chosen within the rank's defined ranges. Attacks are
 * randomly selected from the rank's attack template pool. Abilities and
 * immunities are sampled from their respective pools.
 *
 * @param rank - The rank letter (F through S)
 * @returns A fully formed Monster object
 */
export function generateMonster(rank: string): Monster {
  const config = loadRankConfig(rank);
  const normalised = rank.toUpperCase() as Rank;
  generationCounter++;

  // Pick a creature type and name pattern
  const creatureType = config.creatureTypes
    ? pickRandom(config.creatureTypes)
    : `Creature-${generationCounter}`;
  const namePattern = config.namePatterns
    ? pickRandom(config.namePatterns)
    : '{creature}';
  const name = namePattern.replace('{creature}', creatureType);

  // Pick a description
  const typeList = pickRandom(config.types);
  const typeStr = typeList.join(' ');
  const descTemplate = config.descriptionTemplates
    ? pickRandom(config.descriptionTemplates)
    : 'A {type} creature.';
  const description = descTemplate.replace(/{type}/g, typeStr);

  // Core stats
  const health = randInt(config.health);
  const defense = randInt(config.defense);
  const actions = randInt(config.actions);
  const speed = randInt(config.speed);
  const restCheck = randInt(config.restCheck);

  // Size and movement
  const size = pickRandom(config.sizes) as Monster['size'];
  const movement_types = pickRandom(config.movementTypes) as Monster['movement_types'];

  // Attitude
  const attitude = pickRandom(config.attitudes) as Monster['attitude'];

  // Attacks: pick a random count of templates
  const attackCount = randInt(config.attacks.count);
  const attacks: Attack[] = [];
  for (let i = 0; i < attackCount; i++) {
    const template = pickRandom(config.attacks.templates);
    attacks.push({ ...template });
  }
  // Ensure at least one attack
  if (attacks.length === 0 && config.attacks.templates.length > 0) {
    attacks.push({ ...config.attacks.templates[0] });
  }

  // Special abilities
  const abilityCount = randInt(config.abilities.count);
  const abilityPool = loadAbilityTable(config.abilities.table);
  const specialAbilities = abilityPool.length > 0
    ? pickRandomN(abilityPool, abilityCount).map(a => {
        // Extract just the ability name (before the colon)
        const colonIdx = a.indexOf(':');
        return colonIdx > 0 ? a.substring(0, colonIdx) : a;
      })
    : [];

  // Immunities
  const immunityCount = randInt(config.immunities.count);
  const immunities = pickRandomN(config.immunities.options, immunityCount);

  return {
    name,
    description,
    health,
    defense,
    actions,
    speed,
    movement_types,
    attacks,
    specialAbilities,
    restCheck,
    immunities,
    size,
    type: typeList,
    rank: normalised,
    attitude,
  };
}

/**
 * Generate multiple random monsters at a given rank.
 *
 * If multiple monsters share the same name, instance numbers are appended
 * to distinguish them (e.g. "Elder Drake #1", "Elder Drake #2").
 *
 * @param rank - The rank letter
 * @param count - How many monsters to generate
 * @returns Array of generated monsters
 */
export function generateMonsters(rank: string, count: number): Monster[] {
  const monsters: Monster[] = [];
  for (let i = 0; i < count; i++) {
    monsters.push(generateMonster(rank));
  }

  // Deduplicate names
  const nameCounts = new Map<string, number>();
  for (const m of monsters) {
    nameCounts.set(m.name, (nameCounts.get(m.name) ?? 0) + 1);
  }

  const nameIndices = new Map<string, number>();
  for (const m of monsters) {
    if ((nameCounts.get(m.name) ?? 0) > 1) {
      const idx = (nameIndices.get(m.name) ?? 0) + 1;
      nameIndices.set(m.name, idx);
      m.name = `${m.name} #${idx}`;
    }
  }

  return monsters;
}

/**
 * Reset the generation counter. Useful between test runs.
 */
export function resetGenerationCounter(): void {
  generationCounter = 0;
}
