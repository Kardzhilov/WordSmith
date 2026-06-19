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
  it('aggregates win rates, average rounds, participant survival, and casualty buckets', () => {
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

    expect(result.summary).toMatchObject({
      trials: 3,
      partyWinRate: 1 / 3,
      enemyWinRate: 1 / 3,
      drawRate: 1 / 3,
      averageRounds: 10 / 3,
    });
    expect(result.participants).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'hero', team: 'party', survivalRate: 2 / 3, averageDeathRound: 3 }),
      expect.objectContaining({ id: 'goblin', team: 'enemy', survivalRate: 1 / 3, averageDeathRound: 2 }),
    ]));
    expect(result.casualtyDistribution.party).toEqual({ 0: 2, 1: 1 });
    expect(result.casualtyDistribution.enemy).toEqual({ 0: 1, 1: 2 });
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