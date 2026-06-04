
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Monster, Attack } from '../../src/types/Monster.js';
import type { RankConfig, RankRange } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const GENERATION_DIR = resolve(__dirname, '../../src/data/generation');

const VALID_RANKS = ['F', 'E', 'D', 'C', 'B', 'A', 'S'] as const;
type Rank = typeof VALID_RANKS[number];


function randInt(range: RankRange): number {
  return Math.floor(Math.random() * (range.max - range.min + 1)) + range.min;
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickRandomN<T>(arr: readonly T[], count: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}


const rankConfigCache = new Map<string, RankConfig>();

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

function loadAbilityTable(tableName: string): string[] {
  const filePath = resolve(GENERATION_DIR, `${tableName}.json`);
  try {
    const raw = readFileSync(filePath, 'utf-8');
    return JSON.parse(raw) as string[];
  } catch {
    return [];
  }
}


let generationCounter = 0;

export function generateMonster(rank: string): Monster {
  const config = loadRankConfig(rank);
  const normalised = rank.toUpperCase() as Rank;
  generationCounter++;

  const creatureType = config.creatureTypes
    ? pickRandom(config.creatureTypes)
    : `Creature-${generationCounter}`;
  const namePattern = config.namePatterns
    ? pickRandom(config.namePatterns)
    : '{creature}';
  const name = namePattern.replace('{creature}', creatureType);

  const typeList = pickRandom(config.types);
  const typeStr = typeList.join(' ');
  const descTemplate = config.descriptionTemplates
    ? pickRandom(config.descriptionTemplates)
    : 'A {type} creature.';
  const description = descTemplate.replace(/{type}/g, typeStr);

  const health = randInt(config.health);
  const defense = randInt(config.defense);
  const actions = randInt(config.actions);
  const speed = randInt(config.speed);
  const restCheck = randInt(config.restCheck);

  const size = pickRandom(config.sizes) as Monster['size'];
  const movement_types = pickRandom(config.movementTypes) as Monster['movement_types'];

  const attitude = pickRandom(config.attitudes) as Monster['attitude'];

  const attackCount = randInt(config.attacks.count);
  const attacks: Attack[] = [];
  for (let i = 0; i < attackCount; i++) {
    const template = pickRandom(config.attacks.templates);
    attacks.push({ ...template });
  }
  if (attacks.length === 0 && config.attacks.templates.length > 0) {
    attacks.push({ ...config.attacks.templates[0] });
  }

  const abilityCount = randInt(config.abilities.count);
  const abilityPool = loadAbilityTable(config.abilities.table);
  const specialAbilities = abilityPool.length > 0
    ? pickRandomN(abilityPool, abilityCount).map(a => {
        const colonIdx = a.indexOf(':');
        return colonIdx > 0 ? a.substring(0, colonIdx) : a;
      })
    : [];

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

export function generateMonsters(rank: string, count: number): Monster[] {
  const monsters: Monster[] = [];
  for (let i = 0; i < count; i++) {
    monsters.push(generateMonster(rank));
  }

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

export function resetGenerationCounter(): void {
  generationCounter = 0;
}
