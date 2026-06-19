import type { SimulationParticipant } from '../logic/encounterSimulator/types';
import { addTrialToAccumulator, createAggregateSimulationAccumulator, type AggregateSimulationAccumulator } from '../logic/encounterSimulator/aggregate';
import { runSingleTrial } from '../logic/encounterSimulator/turnEngine';

export type EncounterSimulatorWorkerInput =
  | { type: 'runBatch'; trials: number; participants: SimulationParticipant[]; maxRounds: number; seedStart: number }
  | { type: 'cancel' }
  | { type: string; [key: string]: unknown };

export type EncounterSimulatorWorkerOutput =
  | { type: 'progress'; completed: number; total: number }
  | { type: 'batchComplete'; aggregate: AggregateSimulationAccumulator };

type RunBatchMessage = Extract<EncounterSimulatorWorkerInput, { type: 'runBatch' }>;

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function isRunBatchMessage(message: EncounterSimulatorWorkerInput): message is RunBatchMessage {
  return (
    message.type === 'runBatch' &&
    typeof message.trials === 'number' &&
    Array.isArray(message.participants) &&
    typeof message.maxRounds === 'number' &&
    typeof message.seedStart === 'number'
  );
}

export function createEncounterSimulatorWorkerRunner(postMessage: (message: EncounterSimulatorWorkerOutput) => void): {
  handleMessage: (message: EncounterSimulatorWorkerInput) => void;
} {
  let cancelled = false;

  const handleMessage = (message: EncounterSimulatorWorkerInput) => {
    if (message.type === 'cancel') {
      cancelled = true;
      return;
    }
    if (!isRunBatchMessage(message)) return;
    if (cancelled) return;

    const aggregate = createAggregateSimulationAccumulator();
    for (let index = 0; index < message.trials; index += 1) {
      if (cancelled) break;
      const trial = runSingleTrial({
        participants: message.participants,
        maxRounds: message.maxRounds,
        random: seededRandom(message.seedStart + index),
      });
      addTrialToAccumulator(aggregate, trial);
    }

    if (!cancelled) {
      postMessage({ type: 'progress', completed: aggregate.trialCount, total: message.trials });
      postMessage({ type: 'batchComplete', aggregate });
    }
  };

  return { handleMessage };
}
