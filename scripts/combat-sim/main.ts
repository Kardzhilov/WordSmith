/**
 * CLI entry point for the combat simulation tool.
 *
 * Usage:
 *   npm run combat-sim -- --characters <dir> [--monsters <dir>] [--generate <rank>] [options]
 *
 * Loads player character JSON files and monster JSON files (or generates
 * random monsters at a given rank), then runs N simulated battles and
 * outputs detailed statistics.
 *
 * @module main
 */

import { parseArgs } from 'node:util';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { resolve, extname, join } from 'node:path';
import type { Character } from '../../src/types/Character.js';
import type { Monster } from '../../src/types/Monster.js';
import type { SimCombatant } from './types.js';
import { fromCharacter, fromMonster } from './combatant.js';
import { generateMonsters, resetGenerationCounter } from './generator.js';
import { runSimulation, formatReport } from './stats.js';
import { EXHAUSTION_INCREMENT } from './actions.js';

// ---------------------------------------------------------------------------
// CLI argument parsing (Node.js built-in util.parseArgs)
// ---------------------------------------------------------------------------

const HELP_TEXT = `
WordSmith Combat Simulator — Batch-test party vs. enemies

Usage:
  npm run combat-sim -- [options]

Options:
  --characters, -c <dir>     Directory containing character .json files (party side)
  --monsters, -m <dir>       Directory containing monster .json files (enemy side)
  --generate, -g <rank>      Generate random monsters at this rank (F/E/D/C/B/A/S)
  --monster-count, -n <num>  Number of monsters to generate (default: match party size)
  --iterations, -i <num>     Number of battles to simulate (default: 1000)
  --runs, -r <num>           Number of monster generation runs to average (default: 1)
  --verbose, -v              Print one sample battle log in detail
  --help, -h                 Show this help message

Stat Overrides (applied to all monsters):
  --defense-override <num>   Override monster defense to this value
  --hp-override <num>        Override monster max HP to this value
  --tohit-override <num>     Override all monster attack toHit modifiers
  --damage-override <expr>   Override all monster attack damage (e.g. "2d6+3")
  --actions-override <num>   Override monster action count (sets synthetic stamina)

Calibration Sweep:
  --sweep <stat>             Sweep a stat across a range (defense, hp, tohit, damage, actions)
  --sweep-min <num>          Sweep range minimum (default: 10)
  --sweep-max <num>          Sweep range maximum (default: 80)
  --sweep-step <num>         Sweep step size (default: 5)
  --sweep2 <stat>            Optional second sweep dimension for 2D grid search
  --sweep2-min <num>         Second sweep minimum
  --sweep2-max <num>         Second sweep maximum
  --sweep2-step <num>        Second sweep step size

Examples:
  # Test 4 characters against 3 generated Rank-D monsters, 500 battles
  npm run combat-sim -- -c ./my-party/ -g D -n 3 -i 500

  # Test characters against specific monster files
  npm run combat-sim -- -c ./my-party/ -m ./src/data/monsters/E/

  # Test with verbose output to see a sample battle
  npm run combat-sim -- -c ./my-party/ -g E -v

  # Override monster defense to 40 for testing
  npm run combat-sim -- -c ./my-party/ -g F -n 2 --defense-override 40

  # Sweep defense from 20 to 70 in steps of 5
  npm run combat-sim -- -c ./my-party/ -g F -n 2 --sweep defense --sweep-min 20 --sweep-max 70

  # Generate and test against Rank-F (easy) monsters
  npm run combat-sim -- -c ./my-party/ -g F -n 5 -i 2000
`;

function printHelp(): void {
  console.log(HELP_TEXT);
}

interface ParsedCLIArgs {
  characters?: string;
  monsters?: string;
  generate?: string;
  monsterCount?: number;
  iterations: number;
  runs: number;
  verbose: boolean;
  defenseOverride?: number;
  hpOverride?: number;
  tohitOverride?: number;
  damageOverride?: string;
  actionsOverride?: number;
  sweep?: string;
  sweepMin: number;
  sweepMax: number;
  sweepStep: number;
  sweep2?: string;
  sweep2Min: number;
  sweep2Max: number;
  sweep2Step: number;
}

function parseCLIArgs(): ParsedCLIArgs {
  const { values } = parseArgs({
    options: {
      characters: { type: 'string', short: 'c' },
      monsters: { type: 'string', short: 'm' },
      generate: { type: 'string', short: 'g' },
      'monster-count': { type: 'string', short: 'n' },
      iterations: { type: 'string', short: 'i' },
      runs: { type: 'string', short: 'r' },
      verbose: { type: 'boolean', short: 'v', default: false },
      help: { type: 'boolean', short: 'h', default: false },
      'defense-override': { type: 'string' },
      'hp-override': { type: 'string' },
      'tohit-override': { type: 'string' },
      'damage-override': { type: 'string' },
      'actions-override': { type: 'string' },
      sweep: { type: 'string' },
      'sweep-min': { type: 'string' },
      'sweep-max': { type: 'string' },
      'sweep-step': { type: 'string' },
      sweep2: { type: 'string' },
      'sweep2-min': { type: 'string' },
      'sweep2-max': { type: 'string' },
      'sweep2-step': { type: 'string' },
    },
    strict: true,
  });

  if (values.help) {
    printHelp();
    process.exit(0);
  }

  return {
    characters: values.characters,
    monsters: values.monsters,
    generate: values.generate,
    monsterCount: values['monster-count'] ? parseInt(values['monster-count'], 10) : undefined,
    iterations: values.iterations ? parseInt(values.iterations, 10) : 1000,
    runs: values.runs ? parseInt(values.runs, 10) : 1,
    verbose: values.verbose ?? false,
    defenseOverride: values['defense-override'] ? parseInt(values['defense-override'], 10) : undefined,
    hpOverride: values['hp-override'] ? parseInt(values['hp-override'], 10) : undefined,
    tohitOverride: values['tohit-override'] ? parseInt(values['tohit-override'], 10) : undefined,
    damageOverride: values['damage-override'],
    actionsOverride: values['actions-override'] ? parseInt(values['actions-override'], 10) : undefined,
    sweep: values.sweep,
    sweepMin: values['sweep-min'] ? parseInt(values['sweep-min'], 10) : 10,
    sweepMax: values['sweep-max'] ? parseInt(values['sweep-max'], 10) : 80,
    sweepStep: values['sweep-step'] ? parseInt(values['sweep-step'], 10) : 5,
    sweep2: values.sweep2,
    sweep2Min: values['sweep2-min'] ? parseInt(values['sweep2-min'], 10) : 10,
    sweep2Max: values['sweep2-max'] ? parseInt(values['sweep2-max'], 10) : 80,
    sweep2Step: values['sweep2-step'] ? parseInt(values['sweep2-step'], 10) : 5,
  };
}

// ---------------------------------------------------------------------------
// JSON file loading
// ---------------------------------------------------------------------------

/**
 * Load all .json files from a directory.
 *
 * @param dir - Path to the directory
 * @returns Array of parsed JSON objects with their filenames
 */
function loadJsonFiles<T>(dir: string): { filename: string; data: T }[] {
  const absDir = resolve(dir);
  if (!existsSync(absDir)) {
    throw new Error(`Directory not found: ${absDir}`);
  }

  const stat = statSync(absDir);
  if (!stat.isDirectory()) {
    throw new Error(`Not a directory: ${absDir}`);
  }

  const files = readdirSync(absDir)
    .filter(f => extname(f).toLowerCase() === '.json')
    .sort();

  if (files.length === 0) {
    throw new Error(`No .json files found in ${absDir}`);
  }

  return files.map(filename => {
    const filePath = join(absDir, filename);
    const raw = readFileSync(filePath, 'utf-8');
    const data = JSON.parse(raw) as T;
    return { filename, data };
  });
}

/**
 * Validate that a loaded object looks like a Character.
 * Checks for required fields rather than doing exhaustive type checking.
 *
 * @param obj - The parsed JSON object
 * @param filename - Source filename for error messages
 * @returns true if it's a valid character
 */
function validateCharacter(obj: unknown, filename: string): obj is Character {
  if (!obj || typeof obj !== 'object') {
    console.warn(`  ⚠ Skipping ${filename}: not a valid object`);
    return false;
  }
  const c = obj as Record<string, unknown>;
  const required = ['name', 'maxHealth', 'defense', 'maxStamina', 'level', 'species'];
  for (const field of required) {
    if (!(field in c)) {
      console.warn(`  ⚠ Skipping ${filename}: missing required field "${field}"`);
      return false;
    }
  }
  return true;
}

/**
 * Validate that a loaded object looks like a Monster.
 *
 * @param obj - The parsed JSON object
 * @param filename - Source filename for error messages
 * @returns true if it's a valid monster
 */
function validateMonster(obj: unknown, filename: string): obj is Monster {
  if (!obj || typeof obj !== 'object') {
    console.warn(`  ⚠ Skipping ${filename}: not a valid object`);
    return false;
  }
  const m = obj as Record<string, unknown>;
  const required = ['name', 'health', 'defense', 'attacks', 'rank'];
  for (const field of required) {
    if (!(field in m)) {
      console.warn(`  ⚠ Skipping ${filename}: missing required field "${field}"`);
      return false;
    }
  }
  return true;
}

// ---------------------------------------------------------------------------
// Stat overrides
// ---------------------------------------------------------------------------

/**
 * Apply stat overrides to a list of monsters.
 *
 * @param monsters - Monsters to modify (mutated in place)
 * @param args - CLI args containing override values
 */
function applyMonsterOverrides(monsters: Monster[], args: ParsedCLIArgs): void {
  for (const m of monsters) {
    if (args.defenseOverride !== undefined) {
      m.defense = args.defenseOverride;
    }
    if (args.hpOverride !== undefined) {
      m.health = args.hpOverride;
    }
    if (args.tohitOverride !== undefined) {
      for (const attack of m.attacks) {
        attack.toHit = `+${args.tohitOverride}`;
      }
    }
    if (args.damageOverride !== undefined) {
      for (const attack of m.attacks) {
        attack.damage = args.damageOverride;
      }
    }
    if (args.actionsOverride !== undefined) {
      m.actions = args.actionsOverride;
    }
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main(): void {
  const args = parseCLIArgs();

  // Validate arguments
  if (!args.characters) {
    console.error('Error: --characters (-c) is required. Specify a directory of character JSON files.');
    console.error('       Run with --help for usage information.');
    process.exit(1);
  }

  if (!args.monsters && !args.generate) {
    console.error('Error: Either --monsters (-m) or --generate (-g) is required.');
    console.error('       Run with --help for usage information.');
    process.exit(1);
  }

  if (args.iterations < 1) {
    console.error('Error: --iterations must be at least 1.');
    process.exit(1);
  }

  // --- Load characters ---
  console.log(`\nLoading characters from: ${resolve(args.characters)}`);
  const charFiles = loadJsonFiles<unknown>(args.characters);
  const characters: Character[] = [];

  for (const { filename, data } of charFiles) {
    if (validateCharacter(data, filename)) {
      characters.push(data);
      console.log(`  ✓ ${data.name} (Lv.${data.level} ${data.species})`);
    }
  }

  if (characters.length === 0) {
    console.error('Error: No valid character files loaded.');
    process.exit(1);
  }

  // --- Load or generate monsters ---
  const monsters: Monster[] = [];

  if (args.monsters) {
    console.log(`\nLoading monsters from: ${resolve(args.monsters)}`);
    const monsterFiles = loadJsonFiles<unknown>(args.monsters);

    for (const { filename, data } of monsterFiles) {
      if (validateMonster(data, filename)) {
        monsters.push(data);
        console.log(`  ✓ ${data.name} (Rank ${data.rank}, HP ${data.health}, Def ${data.defense})`);
      }
    }
  }

  if (args.generate) {
    const count = args.monsterCount ?? characters.length;
    console.log(`\nGenerating ${count} Rank-${args.generate.toUpperCase()} monster(s)...`);
    resetGenerationCounter();
    const generated = generateMonsters(args.generate, count);
    for (const m of generated) {
      monsters.push(m);
      console.log(`  ✓ ${m.name} (Rank ${m.rank}, HP ${m.health}, Def ${m.defense}, ${m.attacks.length} attacks)`);
    }
  }

  if (monsters.length === 0) {
    console.error('Error: No monsters loaded or generated.');
    process.exit(1);
  }

  // --- Apply stat overrides ---
  applyMonsterOverrides(monsters, args);

  // --- Sweep mode ---
  if (args.sweep) {
    runSweep(args, characters, monsters);
    return;
  }

  // --- Multi-run mode: regenerate monsters each run and average ---
  if (args.runs > 1 && args.generate) {
    runMultiGenerate(args, characters);
    return;
  }

  // --- Convert to SimCombatants ---
  const party: SimCombatant[] = characters.map(c => fromCharacter(c));
  const enemies: SimCombatant[] = monsters.map(m => fromMonster(m, 'enemies', EXHAUSTION_INCREMENT[m.rank.toUpperCase()] ?? 0));

  // --- Run simulation ---
  console.log(`\nRunning ${args.iterations} battle simulations...`);
  const startTime = performance.now();

  const report = runSimulation(party, enemies, args.iterations, args.verbose);

  const elapsed = ((performance.now() - startTime) / 1000).toFixed(2);
  console.log(`Completed in ${elapsed}s`);

  // --- Print report ---
  const partyNames = party.map(p => `${p.name} (Lv.${p.level})`);
  const enemyNames = enemies.map(e => e.name);
  console.log(formatReport(report, partyNames, enemyNames));
}

// ---------------------------------------------------------------------------
// Multi-generation averaging mode
// ---------------------------------------------------------------------------

/**
 * Generate new monsters for each run, simulate, and average results
 * across all generations to capture true expected performance.
 */
function runMultiGenerate(args: ParsedCLIArgs, characters: Character[]): void {
  const count = args.monsterCount ?? characters.length;
  const rank = args.generate!.toUpperCase();
  const party: SimCombatant[] = characters.map(c => fromCharacter(c));

  console.log(`\n╔══════════════════════════════════════════════════════════════╗`);
  console.log(`║           MULTI-RUN VALIDATION (${args.runs} generations)`.padEnd(61) + `║`);
  console.log(`╚══════════════════════════════════════════════════════════════╝`);
  console.log(`  Rank ${rank}, ${count} monsters, ${args.iterations} battles per run\n`);

  const header = `${'Run'.padStart(5)} │ ${'Win%'.padStart(6)} │ ${'Rounds'.padStart(6)} │ Monster Stats`;
  console.log(header);
  console.log('─'.repeat(5) + '─┼─' + '─'.repeat(6) + '─┼─' + '─'.repeat(6) + '─┼─' + '─'.repeat(40));

  let totalWinRate = 0;
  let totalRounds = 0;

  for (let run = 1; run <= args.runs; run++) {
    resetGenerationCounter();
    const monsters = generateMonsters(rank, count);
    applyMonsterOverrides(monsters, args);
    const enemies: SimCombatant[] = monsters.map(m => fromMonster(m, 'enemies', EXHAUSTION_INCREMENT[m.rank.toUpperCase()] ?? 0));
    const report = runSimulation(party, enemies, args.iterations, false);

    totalWinRate += report.partyWinRate;
    totalRounds += report.avgRounds;

    const winPct = (report.partyWinRate * 100).toFixed(1);
    const rounds = report.avgRounds.toFixed(1);
    const statsStr = monsters.map(m => `${m.name}(HP${m.health}/D${m.defense}/${m.attacks.length}atk)`).join(', ');
    console.log(`${String(run).padStart(5)} │ ${winPct.padStart(5)}% │ ${rounds.padStart(6)} │ ${statsStr}`);
  }

  const avgWin = ((totalWinRate / args.runs) * 100).toFixed(1);
  const avgRounds = (totalRounds / args.runs).toFixed(1);
  console.log('─'.repeat(5) + '─┼─' + '─'.repeat(6) + '─┼─' + '─'.repeat(6) + '─┼─' + '─'.repeat(40));
  console.log(`${'AVG'.padStart(5)} │ ${avgWin.padStart(5)}% │ ${avgRounds.padStart(6)} │`);

  const winOk = totalWinRate / args.runs >= 0.60 && totalWinRate / args.runs <= 0.70;
  const roundsOk = totalRounds / args.runs >= 3.0 && totalRounds / args.runs <= 6.0;
  const status = (winOk && roundsOk) ? '★ BOTH TARGETS MET' : winOk ? '✓ win% on target' : roundsOk ? '✓ rounds on target' : '✗ off target';
  console.log(`\n  Result: ${status} (target: 60-70% party win, 3-6 avg rounds)\n`);
}

// ---------------------------------------------------------------------------
// Sweep mode
// ---------------------------------------------------------------------------

/**
 * Run a calibration sweep, testing multiple values of one or two stats
 * and printing a compact comparison table.
 *
 * @param args - CLI arguments
 * @param characters - Loaded characters
 * @param baseMonsters - Base monsters (before sweep override)
 */
function runSweep(
  args: ParsedCLIArgs,
  characters: Character[],
  baseMonsters: Monster[],
): void {
  const validStats = ['defense', 'hp', 'tohit', 'damage', 'actions'];
  const stat = args.sweep!.toLowerCase();
  if (!validStats.includes(stat)) {
    console.error(`Error: --sweep must be one of: ${validStats.join(', ')}`);
    process.exit(1);
  }

  if (args.sweep2) {
    const stat2 = args.sweep2.toLowerCase();
    if (!validStats.includes(stat2)) {
      console.error(`Error: --sweep2 must be one of: ${validStats.join(', ')}`);
      process.exit(1);
    }
    runSweep2D(args, characters, baseMonsters, stat, stat2);
    return;
  }

  const party: SimCombatant[] = characters.map(c => fromCharacter(c));

  console.log(`\n╔══════════════════════════════════════════════════════════════╗`);
  console.log(`║              CALIBRATION SWEEP: ${stat.toUpperCase().padEnd(26)}║`);
  console.log(`╚══════════════════════════════════════════════════════════════╝`);
  console.log(`  Range: ${args.sweepMin}–${args.sweepMax} (step ${args.sweepStep}), ${args.iterations} iterations each\n`);

  // Table header
  const header = `${'Value'.padStart(7)} │ ${'Party Win'.padStart(10)} │ ${'Enemy Win'.padStart(10)} │ ${'Draw'.padStart(6)} │ ${'Avg Rounds'.padStart(10)} │ Status`;
  console.log(`┌${'─'.repeat(7)}┬${'─'.repeat(12)}┬${'─'.repeat(12)}┬${'─'.repeat(8)}┬${'─'.repeat(12)}┬${'─'.repeat(14)}┐`);
  console.log(`│${header}│`);
  console.log(`├${'─'.repeat(7)}┼${'─'.repeat(12)}┼${'─'.repeat(12)}┼${'─'.repeat(8)}┼${'─'.repeat(12)}┼${'─'.repeat(14)}┤`);

  for (let val = args.sweepMin; val <= args.sweepMax; val += args.sweepStep) {
    const monsters = cloneMonsters(baseMonsters);
    applyStatOverride(monsters, stat, val);
    const enemies: SimCombatant[] = monsters.map(m => fromMonster(m, 'enemies', EXHAUSTION_INCREMENT[m.rank.toUpperCase()] ?? 0));
    const report = runSimulation(party, enemies, args.iterations, false);
    printSweepRow(val, report);
  }

  console.log(`└${'─'.repeat(7)}┴${'─'.repeat(12)}┴${'─'.repeat(12)}┴${'─'.repeat(8)}┴${'─'.repeat(12)}┴${'─'.repeat(14)}┘`);
}

/** Apply a stat override by name to a list of monsters. */
function applyStatOverride(monsters: Monster[], stat: string, val: number): void {
  for (const m of monsters) {
    if (stat === 'defense') m.defense = val;
    else if (stat === 'hp') m.health = val;
    else if (stat === 'actions') m.actions = val;
    else if (stat === 'tohit') {
      for (const attack of m.attacks) attack.toHit = `+${val}`;
    } else if (stat === 'damage') {
      for (const attack of m.attacks) attack.damage = `1d${val}`;
    }
  }
}

/** Deep-clone a list of monsters. */
function cloneMonsters(monsters: Monster[]): Monster[] {
  return monsters.map(m => ({
    ...m,
    attacks: m.attacks.map(a => ({ ...a })),
    movement_types: [...m.movement_types],
    immunities: [...m.immunities],
    type: [...m.type],
  }));
}

/** Print one row of a sweep table. */
function printSweepRow(val: number, report: ReturnType<typeof runSimulation>): void {
  const winPct = (report.partyWinRate * 100).toFixed(1);
  const enemyPct = (report.enemyWinRate * 100).toFixed(1);
  const drawPct = (report.drawRate * 100).toFixed(1);
  const rounds = report.avgRounds.toFixed(1);

  const winOk = report.partyWinRate >= 0.60 && report.partyWinRate <= 0.70;
  const roundsOk = report.avgRounds >= 3.0 && report.avgRounds <= 6.0;
  let status = '';
  if (winOk && roundsOk) status = '  ★ TARGET ★';
  else if (winOk) status = '  ✓ win ok  ';
  else if (roundsOk) status = '  ✓ rnds ok ';
  else status = '            ';

  console.log(
    `│${String(val).padStart(7)} │ ${winPct.padStart(9)}% │ ${enemyPct.padStart(9)}% │ ${drawPct.padStart(5)}% │ ${rounds.padStart(10)} │${status}│`
  );
}

/**
 * Run a 2D calibration sweep across two stats simultaneously.
 * Outputs a grid with stat1 as rows and stat2 as columns.
 */
function runSweep2D(
  args: ParsedCLIArgs,
  characters: Character[],
  baseMonsters: Monster[],
  stat1: string,
  stat2: string,
): void {
  const party: SimCombatant[] = characters.map(c => fromCharacter(c));

  // Build value arrays
  const vals1: number[] = [];
  for (let v = args.sweepMin; v <= args.sweepMax; v += args.sweepStep) vals1.push(v);
  const vals2: number[] = [];
  for (let v = args.sweep2Min; v <= args.sweep2Max; v += args.sweep2Step) vals2.push(v);

  console.log(`\n╔══════════════════════════════════════════════════════════════════════╗`);
  console.log(`║  2D CALIBRATION SWEEP: ${stat1.toUpperCase()} × ${stat2.toUpperCase()}`.padEnd(69) + `║`);
  console.log(`╚══════════════════════════════════════════════════════════════════════╝`);
  console.log(`  ${stat1}: ${args.sweepMin}–${args.sweepMax} (step ${args.sweepStep})`);
  console.log(`  ${stat2}: ${args.sweep2Min}–${args.sweep2Max} (step ${args.sweep2Step})`);
  console.log(`  ${args.iterations} iterations per cell\n`);
  console.log(`  Cell format: win% / avg rounds    ★ = both targets met\n`);

  // Header row
  const colWidth = 14;
  let headerLine = `${stat1.padStart(7)} │`;
  for (const v2 of vals2) {
    headerLine += ` ${(stat2 + '=' + v2).padStart(colWidth - 1)}`;
  }
  console.log(headerLine);
  console.log('─'.repeat(8) + '┼' + '─'.repeat(vals2.length * colWidth));

  for (const v1 of vals1) {
    let line = `${String(v1).padStart(7)} │`;
    for (const v2 of vals2) {
      const monsters = cloneMonsters(baseMonsters);
      applyStatOverride(monsters, stat1, v1);
      applyStatOverride(monsters, stat2, v2);
      const enemies: SimCombatant[] = monsters.map(m => fromMonster(m, 'enemies', EXHAUSTION_INCREMENT[m.rank.toUpperCase()] ?? 0));
      const report = runSimulation(party, enemies, args.iterations, false);

      const winPct = (report.partyWinRate * 100).toFixed(0);
      const rounds = report.avgRounds.toFixed(1);
      const winOk = report.partyWinRate >= 0.60 && report.partyWinRate <= 0.70;
      const roundsOk = report.avgRounds >= 3.0 && report.avgRounds <= 6.0;
      const marker = (winOk && roundsOk) ? '★' : (winOk || roundsOk) ? '·' : ' ';
      const cell = `${winPct}%/${rounds}r${marker}`;
      line += ` ${cell.padStart(colWidth - 1)}`;
    }
    console.log(line);
  }
  console.log('');
}

// Run
main();
