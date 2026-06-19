import { describe, expect, it } from 'vitest';
import { createEncounterSimulatorWorkerRunner } from './encounterSimulatorRunner';
import type { SimulationParticipant } from '../logic/encounterSimulator/types';

const participant = (id: string, team: 'party' | 'enemy', health: number): SimulationParticipant => ({
  id,
  name: id,
  team,
  source: team === 'party' ? { kind: 'characterProfile', characterId: id } : { kind: 'monster', name: id, rank: 'F' },
  maxHealth: health,
  currentHealth: health,
  maxStamina: 10,
  currentStamina: 10,
  defense: 0,
  regenerationRate: 0,
  speed: 10,
  actionsPerTurn: 1,
  immunities: [],
  weaknesses: [],
  resistances: [],
  actions: [{ kind: 'basicFallback', name: 'Strike', damageFormula: '5', damageType: 'Normal', staminaCost: 1 }],
});

describe('createEncounterSimulatorWorkerRunner', () => {
  it('runs a seeded batch and posts progress before completion', () => {
    const messages: unknown[] = [];
    const runner = createEncounterSimulatorWorkerRunner((message) => messages.push(message));

    runner.handleMessage({
      type: 'runBatch',
      trials: 3,
      participants: [participant('hero', 'party', 20), participant('goblin', 'enemy', 4)],
      maxRounds: 5,
      seedStart: 10,
    });

    expect(messages[0]).toMatchObject({ type: 'progress', completed: 3, total: 3 });
    expect(messages[1]).toMatchObject({ type: 'batchComplete' });
    expect(messages[1]).toMatchObject({ aggregate: expect.objectContaining({ trialCount: 3 }) });
    expect(messages[1]).not.toHaveProperty('trials');
  });

  it('ignores unknown messages and suppresses completion after cancellation', () => {
    const messages: unknown[] = [];
    const runner = createEncounterSimulatorWorkerRunner((message) => messages.push(message));

    runner.handleMessage({ type: 'unknown' });
    runner.handleMessage({ type: 'cancel' });
    runner.handleMessage({
      type: 'runBatch',
      trials: 2,
      participants: [participant('hero', 'party', 20), participant('goblin', 'enemy', 4)],
      maxRounds: 5,
      seedStart: 1,
    });

    expect(messages).toHaveLength(0);
  });
});
