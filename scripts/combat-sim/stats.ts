/**
 * Statistics collector and formatter for the combat simulation.
 *
 * Runs N iterations of a battle and aggregates results into a
 * SimulationReport with win rates, per-combatant averages, and
 * formatted table output.
 *
 * @module stats
 */

import type {
  SimCombatant,
  BattleResult,
  SimulationReport,
  AverageCombatantStats,
  Side,
} from './types.js';
import { simulateBattle } from './simulation.js';

// ---------------------------------------------------------------------------
// Core runner
// ---------------------------------------------------------------------------

/**
 * Run the battle simulation N times and aggregate results.
 *
 * @param party - Party-side combatant templates
 * @param enemies - Enemy-side combatant templates
 * @param iterations - Number of battles to run
 * @param verbose - If true, log one sample battle in detail
 * @returns Aggregated simulation report
 */
export function runSimulation(
  party: SimCombatant[],
  enemies: SimCombatant[],
  iterations: number,
  verbose = false
): SimulationReport {
  const results: BattleResult[] = [];
  let sampleBattle: BattleResult | undefined;

  for (let i = 0; i < iterations; i++) {
    // Log the first battle in verbose mode
    const isVerbose = verbose && i === 0;
    const result = simulateBattle(party, enemies, isVerbose);
    results.push(result);
    if (isVerbose) sampleBattle = result;
  }

  // Tally wins
  let partyWins = 0;
  let enemyWins = 0;
  let draws = 0;
  let totalRounds = 0;

  for (const r of results) {
    if (r.winner === 'party') partyWins++;
    else if (r.winner === 'enemies') enemyWins++;
    else draws++;
    totalRounds += r.rounds;
  }

  // Per-combatant aggregation
  // Build a map of combatant names → accumulated stats
  const combatantAccum = new Map<string, {
    name: string;
    side: Side;
    sourceType: 'character' | 'monster';
    totalDamageDealt: number;
    totalDamageTaken: number;
    totalHitsLanded: number;
    totalHitsMissed: number;
    totalAbilitiesUsed: number;
    totalTimesUnconscious: number;
    timesSurvived: number;
    totalHealthRemaining: number;
    count: number;
  }>();

  for (const r of results) {
    for (const cr of r.combatantResults) {
      const key = `${cr.side}:${cr.name}`;
      const existing = combatantAccum.get(key);
      if (existing) {
        existing.totalDamageDealt += cr.damageDealt;
        existing.totalDamageTaken += cr.damageTaken;
        existing.totalHitsLanded += cr.hitsLanded;
        existing.totalHitsMissed += cr.hitsMissed;
        existing.totalAbilitiesUsed += cr.abilitiesUsed;
        existing.totalTimesUnconscious += cr.timesUnconscious;
        existing.timesSurvived += (cr.finalStatus === 'active' || cr.finalStatus === 'stable') ? 1 : 0;
        existing.totalHealthRemaining += cr.healthRemaining;
        existing.count++;
      } else {
        combatantAccum.set(key, {
          name: cr.name,
          side: cr.side,
          sourceType: cr.sourceType,
          totalDamageDealt: cr.damageDealt,
          totalDamageTaken: cr.damageTaken,
          totalHitsLanded: cr.hitsLanded,
          totalHitsMissed: cr.hitsMissed,
          totalAbilitiesUsed: cr.abilitiesUsed,
          totalTimesUnconscious: cr.timesUnconscious,
          timesSurvived: (cr.finalStatus === 'active' || cr.finalStatus === 'stable') ? 1 : 0,
          totalHealthRemaining: cr.healthRemaining,
          count: 1,
        });
      }
    }
  }

  const combatantStats: AverageCombatantStats[] = [];
  for (const [, acc] of combatantAccum) {
    const n = acc.count;
    combatantStats.push({
      name: acc.name,
      side: acc.side,
      sourceType: acc.sourceType,
      avgDamageDealt: acc.totalDamageDealt / n,
      avgDamageTaken: acc.totalDamageTaken / n,
      avgHitsLanded: acc.totalHitsLanded / n,
      avgHitsMissed: acc.totalHitsMissed / n,
      avgAbilitiesUsed: acc.totalAbilitiesUsed / n,
      avgTimesUnconscious: acc.totalTimesUnconscious / n,
      survivalRate: acc.timesSurvived / n,
      avgHealthRemaining: acc.totalHealthRemaining / n,
    });
  }

  // Sort: party first, then enemies, alphabetically within each group
  combatantStats.sort((a, b) => {
    if (a.side !== b.side) return a.side === 'party' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return {
    iterations,
    partyWinRate: partyWins / iterations,
    enemyWinRate: enemyWins / iterations,
    drawRate: draws / iterations,
    avgRounds: totalRounds / iterations,
    combatantStats,
    sampleBattle,
  };
}

// ---------------------------------------------------------------------------
// Output formatting
// ---------------------------------------------------------------------------

/**
 * Format a simulation report as a human-readable string for terminal output.
 *
 * @param report - The simulation report to format
 * @param partyNames - Names of party members (for the header)
 * @param enemyNames - Names of enemies (for the header)
 * @returns Formatted string ready to print
 */
export function formatReport(
  report: SimulationReport,
  partyNames: string[],
  enemyNames: string[]
): string {
  const lines: string[] = [];

  lines.push('');
  lines.push('╔══════════════════════════════════════════════════════════════╗');
  lines.push('║               COMBAT SIMULATION REPORT                     ║');
  lines.push('╚══════════════════════════════════════════════════════════════╝');
  lines.push('');

  // Matchup
  lines.push(`  Party:   ${partyNames.join(', ')}`);
  lines.push(`  Enemies: ${enemyNames.join(', ')}`);
  lines.push(`  Battles: ${report.iterations}`);
  lines.push('');

  // Win rates
  lines.push('┌────────────────────────────────────────┐');
  lines.push('│           BATTLE OUTCOMES              │');
  lines.push('├────────────────────────────────────────┤');
  lines.push(`│  Party Win Rate:  ${(report.partyWinRate * 100).toFixed(1).padStart(6)}%            │`);
  lines.push(`│  Enemy Win Rate:  ${(report.enemyWinRate * 100).toFixed(1).padStart(6)}%            │`);
  lines.push(`│  Draw Rate:       ${(report.drawRate * 100).toFixed(1).padStart(6)}%            │`);
  lines.push(`│  Avg Rounds:      ${report.avgRounds.toFixed(1).padStart(6)}             │`);
  lines.push('└────────────────────────────────────────┘');
  lines.push('');

  // Per-combatant table
  lines.push('┌─────────────────────────────────────────────────────────────────────────────────────────────────────────┐');
  lines.push('│                              PER-COMBATANT AVERAGES                                                    │');
  lines.push('├──────────────────────┬──────┬──────────┬──────────┬───────┬────────┬──────────┬──────────┬─────────────┤');
  lines.push('│ Name                 │ Side │ Avg Dmg  │ Avg Taken│ Hits  │ Misses │ Abilities│ Survival │ Avg HP Left │');
  lines.push('├──────────────────────┼──────┼──────────┼──────────┼───────┼────────┼──────────┼──────────┼─────────────┤');

  for (const cs of report.combatantStats) {
    const name = cs.name.length > 20 ? cs.name.slice(0, 19) + '…' : cs.name.padEnd(20);
    const side = cs.side === 'party' ? 'PTY  ' : 'ENM  ';
    const dmg = cs.avgDamageDealt.toFixed(1).padStart(8);
    const taken = cs.avgDamageTaken.toFixed(1).padStart(8);
    const hits = cs.avgHitsLanded.toFixed(1).padStart(5);
    const misses = cs.avgHitsMissed.toFixed(1).padStart(6);
    const abilities = cs.avgAbilitiesUsed.toFixed(1).padStart(8);
    const survival = (cs.survivalRate * 100).toFixed(0).padStart(6) + '%';
    const hpLeft = cs.avgHealthRemaining.toFixed(1).padStart(11);
    lines.push(`│ ${name} │ ${side}│ ${dmg} │ ${taken} │ ${hits} │ ${misses} │ ${abilities} │ ${survival}  │ ${hpLeft} │`);
  }

  lines.push('└──────────────────────┴──────┴──────────┴──────────┴───────┴────────┴──────────┴──────────┴─────────────┘');
  lines.push('');

  return lines.join('\n');
}
