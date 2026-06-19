import type { SimulationParticipant } from '../logic/encounterSimulator/types';
import type { SingleTrialResult } from '../logic/encounterSimulator/turnEngine';
import {
  addTrialToAccumulator,
  createAggregateSimulationAccumulator,
  finalizeAggregateSimulationAccumulator,
  mergeAggregateSimulationAccumulators,
  type AggregateSimulationAccumulator,
  type AggregateSimulationResult,
} from '../logic/encounterSimulator/aggregate';

interface WorkerLike {
  onmessage: ((event: MessageEvent<WorkerMessage>) => void) | null;
  onerror?: ((event: { message?: string }) => void) | null;
  postMessage(message: WorkerMessage): void;
  terminate(): void;
}

type WorkerMessage =
  | { type: 'runBatch'; trials: number; participants: SimulationParticipant[]; maxRounds: number; seedStart: number }
  | { type: 'cancel' }
  | { type: 'progress'; completed: number; total: number }
  | { type: 'batchComplete'; aggregate: AggregateSimulationAccumulator }
  | { type: 'batchComplete'; trials: SingleTrialResult[] }
  | { type: 'error'; message: string };

export interface EncounterSimulationWorkerRequest {
  participants: SimulationParticipant[];
  iterations: number;
  maxRounds: number;
  workerCount?: number;
  batchSize?: number;
  seed?: number;
}

export interface EncounterSimulationProgress {
  completedIterations: number;
  totalIterations: number;
  activeWorkers: number;
  completedBatches: number;
  totalBatches: number;
  elapsedMs: number;
  trialsPerSecond: number;
}

export interface EncounterSimulationPerformance {
  elapsedMs: number;
  trialsPerSecond: number;
  workerCount: number;
  completedBatches: number;
  totalBatches: number;
  cancelled: boolean;
  partial: boolean;
}

export type EncounterSimulationWorkerResult = AggregateSimulationResult & {
  cancelled: boolean;
  performance: EncounterSimulationPerformance;
};

export interface RunEncounterSimulationOptions {
  request: EncounterSimulationWorkerRequest;
  createWorker?: () => WorkerLike;
  onProgress?: (progress: EncounterSimulationProgress) => void;
}

export interface EncounterSimulationJobHandle {
  result: Promise<EncounterSimulationWorkerResult>;
  cancel: () => void;
}

function defaultCreateWorker(): WorkerLike {
  return new Worker(new URL('../workers/encounterSimulator.worker.ts', import.meta.url), { type: 'module' }) as WorkerLike;
}

function createBatches(iterations: number, batchSize: number): number[] {
  const batches: number[] = [];
  let remaining = iterations;
  while (remaining > 0) {
    const size = Math.min(batchSize, remaining);
    batches.push(size);
    remaining -= size;
  }
  return batches;
}

function defaultBatchSize(iterations: number): number {
  const targetBatchCount = 32;
  return Math.max(10, Math.ceil(iterations / targetBatchCount));
}

function defaultWorkerCount(): number {
  const hardware = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : undefined;
  return Math.max(1, Math.min(4, (hardware ?? 2) - 1 || 1));
}

const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export function runEncounterSimulation({
  request,
  createWorker = defaultCreateWorker,
  onProgress,
}: RunEncounterSimulationOptions): EncounterSimulationJobHandle {
  const requestedIterations = Math.max(0, request.iterations);
  const batchSize = Math.max(1, request.batchSize ?? defaultBatchSize(requestedIterations));
  const batches = createBatches(requestedIterations, batchSize);
  const workerCount = batches.length === 0 ? 0 : Math.max(1, Math.min(request.workerCount ?? defaultWorkerCount(), batches.length));
  const workers: WorkerLike[] = [];
  const aggregateAccumulator = createAggregateSimulationAccumulator();
  const startTime = now();
  let completedIterations = 0;
  let completedBatches = 0;
  let nextBatchIndex = 0;
  let cancelled = false;

  let resolveResult: (result: EncounterSimulationWorkerResult) => void;
  let rejectResult: (error: Error) => void;
  const result = new Promise<EncounterSimulationWorkerResult>((resolve, reject) => {
    resolveResult = resolve;
    rejectResult = reject;
  });

  const buildPerformance = (wasCancelled: boolean): EncounterSimulationPerformance => {
    const elapsedMs = Math.max(0, now() - startTime);
    const elapsedSeconds = Math.max(0.001, elapsedMs / 1000);
    return {
      elapsedMs,
      trialsPerSecond: aggregateAccumulator.trialCount / elapsedSeconds,
      workerCount: workers.length,
      completedBatches,
      totalBatches: batches.length,
      cancelled: wasCancelled,
      partial: aggregateAccumulator.trialCount < requestedIterations,
    };
  };

  const buildResult = (wasCancelled: boolean): EncounterSimulationWorkerResult => ({
    ...finalizeAggregateSimulationAccumulator(aggregateAccumulator),
    cancelled: wasCancelled,
    performance: buildPerformance(wasCancelled),
  });

  const maybeComplete = () => {
    if (!cancelled && completedBatches === batches.length) {
      workers.forEach((worker) => worker.terminate());
      resolveResult(buildResult(false));
    }
  };

  const reportProgress = () => {
    const elapsedMs = Math.max(0, now() - startTime);
    const elapsedSeconds = Math.max(0.001, elapsedMs / 1000);
    onProgress?.({
      completedIterations,
      totalIterations: requestedIterations,
      activeWorkers: workers.length,
      completedBatches,
      totalBatches: batches.length,
      elapsedMs,
      trialsPerSecond: completedIterations / elapsedSeconds,
    });
  };

  const postNextBatch = (worker: WorkerLike) => {
    if (cancelled || nextBatchIndex >= batches.length) return;
    const batchIndex = nextBatchIndex;
    nextBatchIndex += 1;
    const previousIterations = batches.slice(0, batchIndex).reduce((sum, size) => sum + size, 0);
    worker.postMessage({
      type: 'runBatch',
      trials: batches[batchIndex],
      participants: request.participants,
      maxRounds: request.maxRounds,
      seedStart: (request.seed ?? 1) + previousIterations,
    });
  };

  if (batches.length === 0) {
    return {
      result: Promise.resolve(buildResult(false)),
      cancel: () => undefined,
    };
  }

  for (let index = 0; index < workerCount; index += 1) {
    const worker = createWorker();
    worker.onmessage = (event) => {
      const message = event.data;
      if (cancelled) return;
      if (message.type === 'progress') {
        completedIterations += message.completed;
      } else if (message.type === 'batchComplete') {
        if ('aggregate' in message) {
          mergeAggregateSimulationAccumulators(aggregateAccumulator, message.aggregate);
        } else {
          for (const trial of message.trials) {
            addTrialToAccumulator(aggregateAccumulator, trial);
          }
        }
        completedBatches += 1;
        reportProgress();
        postNextBatch(worker);
        maybeComplete();
      } else if (message.type === 'error') {
        cancelled = true;
        workers.forEach((activeWorker) => activeWorker.terminate());
        rejectResult(new Error(message.message));
      }
    };
    // A worker that fails to load/parse (or throws fatally) fires `onerror` and never posts a
    // message — without this handler the pool would sit at 0% forever. Surface it as a rejection.
    worker.onerror = (event) => {
      if (cancelled) return;
      cancelled = true;
      workers.forEach((activeWorker) => activeWorker.terminate());
      rejectResult(new Error(event?.message ? `Simulation worker error: ${event.message}` : 'Simulation worker failed to start.'));
    };
    workers.push(worker);
  }

  workers.forEach(postNextBatch);

  return {
    result,
    cancel: () => {
      cancelled = true;
      workers.forEach((worker) => {
        worker.postMessage({ type: 'cancel' });
        worker.terminate();
      });
      resolveResult(buildResult(true));
    },
  };
}