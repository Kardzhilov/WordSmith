import { describe, expect, it } from 'vitest';
import {
  addTrialToAccumulator,
  aggregateTrialResults,
  createAggregateSimulationAccumulator,
  finalizeAggregateSimulationAccumulator,
  mergeAggregateSimulationAccumulators,
} from './aggregate';
import type { SingleTrialResult } from './turnEngine';

const trial = (overrides: Partial<SingleTrialResult>): SingleTrialResult => ({
  winningTeam: 'party',
  rounds: 2,
  eventLog: [],
  participants: [
    { id: 'hero', name: 'Hero', team: 'party', survived: true, deathRound: null, remainingHealth: 6, remainingStamina: 2, damageDealt: 10, damageTaken: 4, restCount: 0 },
    { id: 'goblin', name: 'Goblin', team: 'enemy', survived: false, deathRound: 2, remainingHealth: 0, remainingStamina: 1, damageDealt: 4, damageTaken: 10, restCount: 0 },
  ],
  ...overrides,
});

describe('aggregateTrialResults', () => {
  it('aggregates per-team win rates, average rounds, participant survival, and casualty buckets', () => {
    const result = aggregateTrialResults([
      trial({}),
      trial({
        winningTeam: 'enemy',
        rounds: 3,
        participants: [
          { id: 'hero', name: 'Hero', team: 'party', survived: false, deathRound: 3, remainingHealth: 0, remainingStamina: 0, damageDealt: 5, damageTaken: 12, restCount: 1 },
          { id: 'goblin', name: 'Goblin', team: 'enemy', survived: true, deathRound: null, remainingHealth: 2, remainingStamina: 0, damageDealt: 12, damageTaken: 5, restCount: 1 },
        ],
      }),
      trial({ winningTeam: 'draw', rounds: 5 }),
    ]);

    expect(result.summary.trials).toBe(3);
    expect(result.summary.drawRate).toBe(1 / 3);
    expect(result.summary.averageRounds).toBe(10 / 3);
    // Sorted by teamId for deterministic output.
    expect(result.summary.teamWinRates).toEqual([
      { teamId: 'enemy', winRate: 1 / 3 },
      { teamId: 'party', winRate: 1 / 3 },
    ]);
    expect(result.participants).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'hero', team: 'party', survivalRate: 2 / 3, averageDeathRound: 3 }),
      expect.objectContaining({ id: 'goblin', team: 'enemy', survivalRate: 1 / 3, averageDeathRound: 2 }),
    ]));
    expect(result.casualtyDistribution.party).toEqual({ 0: 2, 1: 1 });
    expect(result.casualtyDistribution.enemy).toEqual({ 0: 1, 1: 2 });
  });

  it('merges accumulators whose trials reference disjoint team ids (N-team)', () => {
    const trialA: SingleTrialResult = {
      winningTeam: 'team-a',
      rounds: 2,
      eventLog: [],
      participants: [
        { id: 'a', name: 'A', team: 'team-a', survived: true, deathRound: null, remainingHealth: 5, remainingStamina: 0, damageDealt: 8, damageTaken: 0, restCount: 0 },
        { id: 'b', name: 'B', team: 'team-b', survived: false, deathRound: 2, remainingHealth: 0, remainingStamina: 0, damageDealt: 0, damageTaken: 8, restCount: 0 },
      ],
    };
    const trialC: SingleTrialResult = {
      winningTeam: 'team-c',
      rounds: 4,
      eventLog: [],
      participants: [
        { id: 'a2', name: 'A2', team: 'team-a', survived: false, deathRound: 4, remainingHealth: 0, remainingStamina: 0, damageDealt: 3, damageTaken: 9, restCount: 0 },
        { id: 'c', name: 'C', team: 'team-c', survived: true, deathRound: null, remainingHealth: 4, remainingStamina: 0, damageDealt: 9, damageTaken: 3, restCount: 0 },
      ],
    };
    const left = createAggregateSimulationAccumulator();
    const right = createAggregateSimulationAccumulator();
    addTrialToAccumulator(left, trialA);
    addTrialToAccumulator(right, trialC);
    mergeAggregateSimulationAccumulators(left, right);
    const merged = finalizeAggregateSimulationAccumulator(left);

    expect(merged).toEqual(aggregateTrialResults([trialA, trialC]));
    expect(merged.summary.teamWinRates).toEqual([
      { teamId: 'team-a', winRate: 0.5 },
      { teamId: 'team-b', winRate: 0 },
      { teamId: 'team-c', winRate: 0.5 },
    ]);
    expect(merged.casualtyDistribution['team-a']).toEqual({ 0: 1, 1: 1 });
    expect(merged.casualtyDistribution['team-b']).toEqual({ 1: 1 });
    expect(merged.casualtyDistribution['team-c']).toEqual({ 0: 1 });
  });

  it('finalizes merged accumulators to the same aggregate result as raw trials', () => {
    const firstTrial = trial({});
    const secondTrial = trial({
      winningTeam: 'enemy',
      rounds: 3,
      participants: [
        { id: 'hero', name: 'Hero', team: 'party', survived: false, deathRound: 3, remainingHealth: 0, remainingStamina: 0, damageDealt: 5, damageTaken: 12, restCount: 1 },
        { id: 'goblin', name: 'Goblin', team: 'enemy', survived: true, deathRound: null, remainingHealth: 2, remainingStamina: 0, damageDealt: 12, damageTaken: 5, restCount: 1 },
      ],
    });
    const thirdTrial = trial({ winningTeam: 'draw', rounds: 5 });
    const firstAccumulator = createAggregateSimulationAccumulator();
    const secondAccumulator = createAggregateSimulationAccumulator();

    addTrialToAccumulator(firstAccumulator, firstTrial);
    addTrialToAccumulator(firstAccumulator, secondTrial);
    addTrialToAccumulator(secondAccumulator, thirdTrial);
    mergeAggregateSimulationAccumulators(firstAccumulator, secondAccumulator);

    expect(finalizeAggregateSimulationAccumulator(firstAccumulator)).toEqual(aggregateTrialResults([
      firstTrial,
      secondTrial,
      thirdTrial,
    ]));
  });
});