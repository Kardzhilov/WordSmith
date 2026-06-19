import { describe, expect, it, vi } from 'vitest';
import { runEncounterSimulation } from './encounterSimulationWorkerPool';
import type { SimulationParticipant } from '../logic/encounterSimulator/types';
import type { SingleTrialResult } from '../logic/encounterSimulator/turnEngine';
import { addTrialToAccumulator, createAggregateSimulationAccumulator } from '../logic/encounterSimulator/aggregate';

type WorkerMessage = { type: string; [key: string]: unknown };

const messageEvent = (data: WorkerMessage): MessageEvent<WorkerMessage> => ({ data } as unknown as MessageEvent<WorkerMessage>);

class FakeWorker {
  onmessage: ((event: MessageEvent<WorkerMessage>) => void) | null = null;
  terminated = false;
  postedMessages: WorkerMessage[] = [];

  constructor(private readonly resultTeam: 'party' | 'enemy') {}

  postMessage(message: WorkerMessage) {
    this.postedMessages.push(message);
    if (message.type === 'runBatch') {
      const trials = Number(message.trials);
      queueMicrotask(() => {
        this.onmessage?.(messageEvent({ type: 'progress', completed: trials, total: trials }));
        this.onmessage?.(messageEvent({
            type: 'batchComplete',
            trials: Array.from({ length: trials }, () => ({
              winningTeam: this.resultTeam,
              rounds: 2,
              eventLog: [],
              participants: [
                { id: 'hero', name: 'Hero', team: 'party', survived: this.resultTeam === 'party', deathRound: this.resultTeam === 'party' ? null : 2, remainingHealth: this.resultTeam === 'party' ? 5 : 0, remainingStamina: 1, damageDealt: 5, damageTaken: 2, restCount: 0 },
                { id: 'goblin', name: 'Goblin', team: 'enemy', survived: this.resultTeam === 'enemy', deathRound: this.resultTeam === 'enemy' ? null : 2, remainingHealth: this.resultTeam === 'enemy' ? 5 : 0, remainingStamina: 1, damageDealt: 2, damageTaken: 5, restCount: 0 },
              ],
            })),
        }));
      });
    }
  }

  terminate() {
    this.terminated = true;
  }
}

class ManualWorker {
  onmessage: ((event: MessageEvent<WorkerMessage>) => void) | null = null;
  terminated = false;
  postedMessages: WorkerMessage[] = [];

  postMessage(message: WorkerMessage) {
    this.postedMessages.push(message);
  }

  completeLatest(resultTeam: 'party' | 'enemy') {
    const message = this.postedMessages[this.postedMessages.length - 1];
    if (!message || message.type !== 'runBatch') return;
    const trials = Number(message.trials);
    this.onmessage?.(messageEvent({ type: 'progress', completed: trials, total: trials }));
    this.onmessage?.(messageEvent({
      type: 'batchComplete',
      trials: Array.from({ length: trials }, () => trial(resultTeam)),
    }));
  }

  terminate() {
    this.terminated = true;
  }
}

class AggregateWorker {
  onmessage: ((event: MessageEvent<WorkerMessage>) => void) | null = null;
  terminated = false;
  postedMessages: WorkerMessage[] = [];

  postMessage(message: WorkerMessage) {
    this.postedMessages.push(message);
    if (message.type === 'runBatch') {
      const trials = Number(message.trials);
      queueMicrotask(() => {
        const aggregate = createAggregateSimulationAccumulator();
        for (let index = 0; index < trials; index += 1) {
          addTrialToAccumulator(aggregate, trial('party'));
        }
        this.onmessage?.(messageEvent({ type: 'progress', completed: trials, total: trials }));
        this.onmessage?.(messageEvent({ type: 'batchComplete', aggregate }));
      });
    }
  }

  terminate() {
    this.terminated = true;
  }
}

const trial = (resultTeam: 'party' | 'enemy'): SingleTrialResult => ({
  winningTeam: resultTeam,
  rounds: 2,
  eventLog: [],
  participants: [
    { id: 'hero', name: 'Hero', team: 'party', survived: resultTeam === 'party', deathRound: resultTeam === 'party' ? null : 2, remainingHealth: resultTeam === 'party' ? 5 : 0, remainingStamina: 1, damageDealt: 5, damageTaken: 2, restCount: 0 },
    { id: 'goblin', name: 'Goblin', team: 'enemy', survived: resultTeam === 'enemy', deathRound: resultTeam === 'enemy' ? null : 2, remainingHealth: resultTeam === 'enemy' ? 5 : 0, remainingStamina: 1, damageDealt: 2, damageTaken: 5, restCount: 0 },
  ],
});

const participant = (id: string, team: 'party' | 'enemy'): SimulationParticipant => ({
  id,
  name: id,
  team,
  source: team === 'party' ? { kind: 'characterProfile', characterId: id } : { kind: 'monster', name: id, rank: 'F' },
  maxHealth: 10,
  currentHealth: 10,
  maxStamina: 10,
  currentStamina: 10,
  defense: 0,
  regenerationRate: 0,
  speed: 10,
  actionsPerTurn: 1,
  immunities: [],
  weaknesses: [],
  resistances: [],
  actions: [],
});

class FailingWorker {
  onmessage: ((event: MessageEvent<WorkerMessage>) => void) | null = null;
  onerror: ((event: { message?: string }) => void) | null = null;
  terminated = false;

  postMessage() {
    queueMicrotask(() => this.onerror?.({ message: 'boom' }));
  }

  terminate() {
    this.terminated = true;
  }
}

describe('runEncounterSimulation', () => {
  it('resolves immediately without creating workers when no iterations are requested', async () => {
    const createWorker = vi.fn(() => new ManualWorker());

    const handle = runEncounterSimulation({
      request: {
        participants: [participant('hero', 'party'), participant('goblin', 'enemy')],
        iterations: 0,
        maxRounds: 5,
        workerCount: 2,
        batchSize: 5,
      },
      createWorker,
    });

    const result = await Promise.race([
      handle.result,
      new Promise<'pending'>((resolve) => setTimeout(() => resolve('pending'), 0)),
    ]);

    expect(result).not.toBe('pending');
    expect(createWorker).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      cancelled: false,
      summary: { trials: 0 },
      performance: { workerCount: 0, completedBatches: 0, totalBatches: 0, cancelled: false, partial: false },
    });
  });

  it('rejects when a worker fails to start instead of hanging at 0%', async () => {
    const failing = new FailingWorker();

    const handle = runEncounterSimulation({
      request: {
        participants: [participant('hero', 'party'), participant('goblin', 'enemy')],
        iterations: 10,
        maxRounds: 5,
        workerCount: 1,
        batchSize: 10,
      },
      createWorker: () => failing,
    });

    await expect(handle.result).rejects.toThrow(/worker error: boom/i);
    expect(failing.terminated).toBe(true);
  });

  it('splits work across workers, reports progress, and aggregates completion', async () => {
    const progress = vi.fn();
    const workers = [new FakeWorker('party'), new FakeWorker('enemy')];

    const handle = runEncounterSimulation({
      request: {
        participants: [participant('hero', 'party'), participant('goblin', 'enemy')],
        iterations: 4,
        maxRounds: 5,
        workerCount: 2,
        batchSize: 2,
      },
      createWorker: () => workers.shift()!,
      onProgress: progress,
    });

    const result = await handle.result;

    expect(progress).toHaveBeenCalledWith(expect.objectContaining({ completedIterations: 2, totalIterations: 4 }));
    expect(result.summary.trials).toBe(4);
    expect(result.summary.teamWinRates).toEqual(expect.arrayContaining([
      { teamId: 'party', winRate: 0.5 },
      { teamId: 'enemy', winRate: 0.5 },
    ]));
    expect(result.performance).toEqual(expect.objectContaining({ workerCount: 2, completedBatches: 2, totalBatches: 2 }));
    expect(result.performance.elapsedMs).toBeGreaterThanOrEqual(0);
  });

  it('queues batches so each worker has only one active batch and all queued work completes', async () => {
    const progress = vi.fn();
    const activeWorkers = [new ManualWorker(), new ManualWorker()];
    const workerQueue = [...activeWorkers];

    const handle = runEncounterSimulation({
      request: {
        participants: [participant('hero', 'party'), participant('goblin', 'enemy')],
        iterations: 25,
        maxRounds: 5,
        workerCount: 2,
        batchSize: 5,
        seed: 100,
      },
      createWorker: () => workerQueue.shift()!,
      onProgress: progress,
    });

    expect(activeWorkers[0].postedMessages.filter((message) => message.type === 'runBatch')).toHaveLength(1);
    expect(activeWorkers[1].postedMessages.filter((message) => message.type === 'runBatch')).toHaveLength(1);

    activeWorkers[0].completeLatest('party');
    expect(activeWorkers[0].postedMessages.filter((message) => message.type === 'runBatch')).toHaveLength(2);
    activeWorkers[1].completeLatest('enemy');
    expect(activeWorkers[1].postedMessages.filter((message) => message.type === 'runBatch')).toHaveLength(2);
    activeWorkers[0].completeLatest('party');
    expect(activeWorkers[0].postedMessages.filter((message) => message.type === 'runBatch')).toHaveLength(3);
    activeWorkers[1].completeLatest('enemy');
    activeWorkers[0].completeLatest('party');

    const result = await handle.result;
    expect(result.summary.trials).toBe(25);
    expect(result.performance).toEqual(expect.objectContaining({ workerCount: 2, completedBatches: 5, totalBatches: 5, cancelled: false, partial: false }));
    expect(progress).toHaveBeenLastCalledWith(expect.objectContaining({ completedIterations: 25, completedBatches: 5, totalBatches: 5 }));
  });

  it('uses adaptive default batch sizing for large simulation requests', async () => {
    const worker = new FakeWorker('party');

    const handle = runEncounterSimulation({
      request: {
        participants: [participant('hero', 'party'), participant('goblin', 'enemy')],
        iterations: 1000,
        maxRounds: 5,
        workerCount: 1,
        seed: 100,
      },
      createWorker: () => worker,
    });

    const result = await handle.result;
    const runBatches = worker.postedMessages.filter((message) => message.type === 'runBatch');

    expect(runBatches).toHaveLength(32);
    expect(runBatches[0]).toMatchObject({ trials: 32, seedStart: 100 });
    expect(runBatches[runBatches.length - 1]).toMatchObject({ trials: 8, seedStart: 1092 });
    expect(result.performance).toEqual(expect.objectContaining({ completedBatches: 32, totalBatches: 32 }));
    expect(result.summary.trials).toBe(1000);
  });

  it('merges aggregate batch payloads without raw trial arrays', async () => {
    const worker = new AggregateWorker();

    const handle = runEncounterSimulation({
      request: {
        participants: [participant('hero', 'party'), participant('goblin', 'enemy')],
        iterations: 4,
        maxRounds: 5,
        workerCount: 1,
        batchSize: 2,
      },
      createWorker: () => worker,
    });

    const result = await handle.result;

    expect(result.summary.trials).toBe(4);
    expect(result.summary.teamWinRates).toEqual(expect.arrayContaining([
      { teamId: 'party', winRate: 1 },
    ]));
    expect(result.performance).toEqual(expect.objectContaining({ completedBatches: 2, totalBatches: 2 }));
  });

  it('terminates workers and settles the result when cancelled', async () => {
    const worker = new FakeWorker('party');
    const handle = runEncounterSimulation({
      request: {
        participants: [participant('hero', 'party'), participant('goblin', 'enemy')],
        iterations: 2,
        maxRounds: 5,
        workerCount: 1,
        batchSize: 2,
      },
      createWorker: () => worker,
    });

    handle.cancel();

    expect(worker.terminated).toBe(true);
    await expect(handle.result).resolves.toMatchObject({ cancelled: true, performance: expect.objectContaining({ cancelled: true, partial: true }) });
  });
});