
import type {
  SimCombatant,
  BattleResult,
  SimulationReport,
  AverageCombatantStats,
  Side,
} from './types.js';
import { simulateBattle } from './simulation.js';


export function runSimulation(
  party: SimCombatant[],
  enemies: SimCombatant[],
  iterations: number,
  verbose = false
): SimulationReport {
  const results: BattleResult[] = [];
  let sampleBattle: BattleResult | undefined;

  for (let i = 0; i < iterations; i++) {
    const isVerbose = verbose && i === 0;
    const result = simulateBattle(party, enemies, isVerbose);
    results.push(result);
    if (isVerbose) sampleBattle = result;
  }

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

  lines.push(`  Party:   ${partyNames.join(', ')}`);
  lines.push(`  Enemies: ${enemyNames.join(', ')}`);
  lines.push(`  Battles: ${report.iterations}`);
  lines.push('');

  lines.push('┌────────────────────────────────────────┐');
  lines.push('│           BATTLE OUTCOMES              │');
  lines.push('├────────────────────────────────────────┤');
  lines.push(`│  Party Win Rate:  ${(report.partyWinRate * 100).toFixed(1).padStart(6)}%            │`);
  lines.push(`│  Enemy Win Rate:  ${(report.enemyWinRate * 100).toFixed(1).padStart(6)}%            │`);
  lines.push(`│  Draw Rate:       ${(report.drawRate * 100).toFixed(1).padStart(6)}%            │`);
  lines.push(`│  Avg Rounds:      ${report.avgRounds.toFixed(1).padStart(6)}             │`);
  lines.push('└────────────────────────────────────────┘');
  lines.push('');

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
