import type { SimulationTeam } from './types';
import type { SingleTrialResult, TrialParticipantOutcome } from './turnEngine';

export interface AggregateParticipantOutcome {
  id: string;
  name: string;
  team: SimulationTeam;
  survivalRate: number;
  averageDeathRound: number | null;
  averageRemainingHealth: number;
  averageDamageDealt: number;
  averageDamageTaken: number;
  averageRestCount: number;
}

export interface TeamWinRate {
  teamId: string;
  winRate: number;
}

export interface AggregateSimulationResult {
  cancelled?: boolean;
  summary: {
    trials: number;
    teamWinRates: TeamWinRate[];
    drawRate: number;
    averageRounds: number;
  };
  participants: AggregateParticipantOutcome[];
  casualtyDistribution: Record<string, Record<number, number>>;
}

export interface ParticipantAccumulator {
  id: string;
  name: string;
  team: SimulationTeam;
  survived: number;
  deathRounds: number[];
  remainingHealth: number;
  damageDealt: number;
  damageTaken: number;
  restCount: number;
}

export interface AggregateSimulationAccumulator {
  trialCount: number;
  teamWins: Record<string, number>;
  draws: number;
  totalRounds: number;
  participantAccumulators: Record<string, ParticipantAccumulator>;
  casualtyDistribution: Record<string, Record<number, number>>;
}

const incrementBucket = (buckets: Record<number, number>, key: number): void => {
  buckets[key] = (buckets[key] ?? 0) + 1;
};

export function createAggregateSimulationAccumulator(): AggregateSimulationAccumulator {
  return {
    trialCount: 0,
    teamWins: {},
    draws: 0,
    totalRounds: 0,
    participantAccumulators: {},
    casualtyDistribution: {},
  };
}

function addParticipant(accumulator: AggregateSimulationAccumulator, participant: TrialParticipantOutcome): void {
  const existing = accumulator.participantAccumulators[participant.id] ?? {
    id: participant.id,
    name: participant.name,
    team: participant.team,
    survived: 0,
    deathRounds: [],
    remainingHealth: 0,
    damageDealt: 0,
    damageTaken: 0,
    restCount: 0,
  };

  existing.survived += participant.survived ? 1 : 0;
  if (participant.deathRound !== null) existing.deathRounds.push(participant.deathRound);
  existing.remainingHealth += participant.remainingHealth;
  existing.damageDealt += participant.damageDealt;
  existing.damageTaken += participant.damageTaken;
  existing.restCount += participant.restCount;
  accumulator.participantAccumulators[participant.id] = existing;
}

export function addTrialToAccumulator(accumulator: AggregateSimulationAccumulator, trial: SingleTrialResult): void {
  accumulator.trialCount += 1;
  if (trial.winningTeam === 'draw') {
    accumulator.draws += 1;
  } else {
    accumulator.teamWins[trial.winningTeam] = (accumulator.teamWins[trial.winningTeam] ?? 0) + 1;
  }
  accumulator.totalRounds += trial.rounds;

  // Count casualties per team this trial (teams with 0 deaths still record a 0 bucket).
  const deathsByTeam: Record<string, number> = {};
  for (const participant of trial.participants) {
    deathsByTeam[participant.team] = (deathsByTeam[participant.team] ?? 0) + (participant.survived ? 0 : 1);
  }
  for (const [teamId, deaths] of Object.entries(deathsByTeam)) {
    const buckets = accumulator.casualtyDistribution[teamId] ?? (accumulator.casualtyDistribution[teamId] = {});
    incrementBucket(buckets, deaths);
  }

  for (const participant of trial.participants) {
    addParticipant(accumulator, participant);
  }
}

function mergeBuckets(target: Record<number, number>, source: Record<number, number>): void {
  for (const [key, count] of Object.entries(source)) {
    const numericKey = Number(key);
    target[numericKey] = (target[numericKey] ?? 0) + count;
  }
}

export function mergeAggregateSimulationAccumulators(
  target: AggregateSimulationAccumulator,
  source: AggregateSimulationAccumulator,
): void {
  target.trialCount += source.trialCount;
  for (const [teamId, wins] of Object.entries(source.teamWins)) {
    target.teamWins[teamId] = (target.teamWins[teamId] ?? 0) + wins;
  }
  target.draws += source.draws;
  target.totalRounds += source.totalRounds;
  for (const [teamId, buckets] of Object.entries(source.casualtyDistribution)) {
    const targetBuckets = target.casualtyDistribution[teamId] ?? (target.casualtyDistribution[teamId] = {});
    mergeBuckets(targetBuckets, buckets);
  }

  for (const participant of Object.values(source.participantAccumulators)) {
    const existing = target.participantAccumulators[participant.id];
    if (!existing) {
      target.participantAccumulators[participant.id] = {
        ...participant,
        deathRounds: [...participant.deathRounds],
      };
      continue;
    }
    existing.survived += participant.survived;
    existing.deathRounds.push(...participant.deathRounds);
    existing.remainingHealth += participant.remainingHealth;
    existing.damageDealt += participant.damageDealt;
    existing.damageTaken += participant.damageTaken;
    existing.restCount += participant.restCount;
    target.participantAccumulators[participant.id] = existing;
  }
}

export function finalizeAggregateSimulationAccumulator(accumulator: AggregateSimulationAccumulator): AggregateSimulationResult {
  const trialCount = accumulator.trialCount;
  const divisor = Math.max(1, trialCount);
  const teamIds = new Set<string>([
    ...Object.keys(accumulator.teamWins),
    ...Object.keys(accumulator.casualtyDistribution),
  ]);
  const teamWinRates: TeamWinRate[] = [...teamIds]
    .sort()
    .map((teamId) => ({ teamId, winRate: (accumulator.teamWins[teamId] ?? 0) / divisor }));

  return {
    summary: {
      trials: trialCount,
      teamWinRates,
      drawRate: accumulator.draws / divisor,
      averageRounds: accumulator.totalRounds / divisor,
    },
    participants: Object.values(accumulator.participantAccumulators).map((participant) => ({
      id: participant.id,
      name: participant.name,
      team: participant.team,
      survivalRate: participant.survived / divisor,
      averageDeathRound: participant.deathRounds.length > 0
        ? participant.deathRounds.reduce((sum, round) => sum + round, 0) / participant.deathRounds.length
        : null,
      averageRemainingHealth: participant.remainingHealth / divisor,
      averageDamageDealt: participant.damageDealt / divisor,
      averageDamageTaken: participant.damageTaken / divisor,
      averageRestCount: participant.restCount / divisor,
    })),
    casualtyDistribution: accumulator.casualtyDistribution,
  };
}

export function aggregateTrialResults(trials: SingleTrialResult[]): AggregateSimulationResult {
  const accumulator = createAggregateSimulationAccumulator();
  for (const trial of trials) {
    addTrialToAccumulator(accumulator, trial);
  }
  return finalizeAggregateSimulationAccumulator(accumulator);
}