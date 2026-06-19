import { describe, expect, it } from 'vitest';
import { runSingleTrial } from './turnEngine';
import type { SimulationParticipant } from './types';

const participant = (overrides: Partial<SimulationParticipant>): SimulationParticipant => ({
  id: 'p',
  name: 'Participant',
  team: 'party',
  source: { kind: 'characterProfile', characterId: 'p' },
  maxHealth: 10,
  currentHealth: 10,
  maxStamina: 6,
  currentStamina: 6,
  defense: 0,
  regenerationRate: 0,
  speed: 10,
  actionsPerTurn: 1,
  immunities: [],
  weaknesses: [],
  resistances: [],
  actions: [{ kind: 'basicFallback', name: 'Strike', damageFormula: '5', damageType: 'Normal', staminaCost: 2 }],
  ...overrides,
});

describe('runSingleTrial', () => {
  it('runs deterministic melee combat until one team dies', () => {
    const result = runSingleTrial({
      participants: [
        participant({ id: 'hero', name: 'Hero', team: 'party', currentHealth: 12, maxHealth: 12 }),
        participant({ id: 'goblin', name: 'Goblin', team: 'enemy', source: { kind: 'monster', name: 'Goblin', rank: 'E' }, currentHealth: 6, maxHealth: 6 }),
      ],
      maxRounds: 10,
    });

    expect(result.winningTeam).toBe('party');
    expect(result.rounds).toBeGreaterThanOrEqual(1);
    expect(result.participants.find((entry) => entry.id === 'hero')).toMatchObject({ survived: true });
    expect(result.participants.find((entry) => entry.id === 'goblin')).toMatchObject({ survived: false, deathRound: 2 });
  });

  it('rests when no available action can be paid for', () => {
    const result = runSingleTrial({
      participants: [
        participant({ id: 'hero', name: 'Hero', team: 'party', currentStamina: 0, maxStamina: 8, actions: [{ kind: 'basicFallback', name: 'Heavy Strike', damageFormula: '8', damageType: 'Normal', staminaCost: 4 }] }),
        participant({ id: 'dummy', name: 'Dummy', team: 'enemy', source: { kind: 'monster', name: 'Dummy', rank: 'F' }, currentHealth: 4, maxHealth: 4, actions: [] }),
      ],
      maxRounds: 3,
    });

    const hero = result.participants.find((entry) => entry.id === 'hero');
    expect(hero?.restCount).toBeGreaterThan(0);
    expect(result.eventLog).toContainEqual(expect.objectContaining({ type: 'rest', participantId: 'hero' }));
  });

  it('uses actionsPerTurn to allow multiple attacks in one round', () => {
    const result = runSingleTrial({
      participants: [
        participant({ id: 'hero', name: 'Hero', team: 'party', actionsPerTurn: 2, currentHealth: 20, maxHealth: 20 }),
        participant({ id: 'goblin', name: 'Goblin', team: 'enemy', source: { kind: 'monster', name: 'Goblin', rank: 'E' }, currentHealth: 10, maxHealth: 10, actions: [] }),
      ],
      maxRounds: 1,
    });

    expect(result.winningTeam).toBe('party');
    expect(result.participants.find((entry) => entry.id === 'goblin')).toMatchObject({ survived: false, deathRound: 1 });
    expect(result.eventLog.filter((event) => event.type === 'attack' && event.participantId === 'hero')).toHaveLength(2);
  });

  it('chooses a payable action that can damage an otherwise immune target', () => {
    const result = runSingleTrial({
      participants: [
        participant({
          id: 'mage',
          name: 'Mage',
          team: 'party',
          currentHealth: 20,
          maxHealth: 20,
          actions: [
            { kind: 'characterAbility', id: 'fire', name: 'Fire Bolt', damageFormula: '6', damageType: 'Fire', staminaCost: 1 },
            { kind: 'characterAbility', id: 'ice', name: 'Ice Bolt', damageFormula: '6', damageType: 'Ice', staminaCost: 1 },
          ],
        }),
        participant({ id: 'ember', name: 'Ember', team: 'enemy', source: { kind: 'monster', name: 'Ember', rank: 'F' }, currentHealth: 6, maxHealth: 6, immunities: ['Fire'], actions: [] }),
      ],
      maxRounds: 1,
    });

    expect(result.eventLog).toContainEqual(expect.objectContaining({ type: 'attack', participantId: 'mage', targetId: 'ember', damage: 6 }));
    expect(result.participants.find((entry) => entry.id === 'ember')).toMatchObject({ survived: false });
  });
});