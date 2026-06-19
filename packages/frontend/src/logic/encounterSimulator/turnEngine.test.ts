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

describe('runSingleTrial — N-team free-for-all', () => {
  it('resolves a 3-team free-for-all to the last surviving team', () => {
    const result = runSingleTrial({
      participants: [
        participant({ id: 'a', name: 'A', team: 'team-a', actionsPerTurn: 2, currentHealth: 50, maxHealth: 50, currentStamina: 20, maxStamina: 20, actions: [{ kind: 'basicFallback', name: 'Smash', damageFormula: '100', damageType: 'Normal', staminaCost: 1 }] }),
        participant({ id: 'b', name: 'B', team: 'team-b', currentHealth: 5, maxHealth: 5, actions: [] }),
        participant({ id: 'c', name: 'C', team: 'team-c', currentHealth: 5, maxHealth: 5, actions: [] }),
      ],
      maxRounds: 5,
    });

    expect(result.winningTeam).toBe('team-a');
    expect(result.participants.find((entry) => entry.id === 'b')).toMatchObject({ survived: false });
    expect(result.participants.find((entry) => entry.id === 'c')).toMatchObject({ survived: false });
  });

  it('does not let same-team allies attack each other', () => {
    const result = runSingleTrial({
      participants: [
        participant({ id: 'a1', name: 'A1', team: 'team-a', currentHealth: 30, maxHealth: 30, actions: [{ kind: 'basicFallback', name: 'Hit', damageFormula: '6', damageType: 'Normal', staminaCost: 1 }] }),
        participant({ id: 'a2', name: 'A2', team: 'team-a', currentHealth: 30, maxHealth: 30, actions: [{ kind: 'basicFallback', name: 'Hit', damageFormula: '6', damageType: 'Normal', staminaCost: 1 }] }),
        participant({ id: 'b', name: 'B', team: 'team-b', currentHealth: 8, maxHealth: 8, actions: [] }),
      ],
      maxRounds: 5,
    });

    expect(result.winningTeam).toBe('team-a');
    expect(result.participants.find((entry) => entry.id === 'a1')).toMatchObject({ survived: true });
    expect(result.participants.find((entry) => entry.id === 'a2')).toMatchObject({ survived: true });
  });

  it('returns draw when maxRounds elapses with two teams still alive', () => {
    const result = runSingleTrial({
      participants: [
        participant({ id: 'a', name: 'A', team: 'team-a', currentHealth: 10, maxHealth: 10, actions: [] }),
        participant({ id: 'b', name: 'B', team: 'team-b', currentHealth: 10, maxHealth: 10, actions: [] }),
      ],
      maxRounds: 3,
    });

    expect(result.winningTeam).toBe('draw');
  });

  it('declares the only team the winner when no hostile team is present', () => {
    const result = runSingleTrial({
      participants: [
        participant({ id: 'a1', name: 'A1', team: 'team-a', currentHealth: 10, maxHealth: 10 }),
        participant({ id: 'a2', name: 'A2', team: 'team-a', currentHealth: 10, maxHealth: 10 }),
      ],
      maxRounds: 5,
    });

    expect(result.winningTeam).toBe('team-a');
    expect(result.eventLog.filter((event) => event.type === 'attack')).toHaveLength(0);
    expect(result.participants.every((entry) => entry.survived)).toBe(true);
  });
});

describe('runSingleTrial — to-hit vs defence', () => {
  it('deals no damage when the attack roll does not exceed the target defence', () => {
    const result = runSingleTrial({
      participants: [
        participant({ id: 'hero', name: 'Hero', team: 'party', currentHealth: 10, maxHealth: 10, currentStamina: 20, maxStamina: 20, actions: [{ kind: 'basicFallback', name: 'Strike', damageFormula: '5', damageType: 'Normal', staminaCost: 1, toHitModifier: 0 }] }),
        participant({ id: 'tank', name: 'Tank', team: 'enemy', source: { kind: 'monster', name: 'Tank', rank: 'F' }, defense: 60, currentHealth: 10, maxHealth: 10, actions: [] }),
      ],
      maxRounds: 5,
      random: () => 0, // d100 roll = 1, 1 + 0 = 1 <= 60 → always miss
    });

    expect(result.winningTeam).toBe('draw');
    expect(result.participants.find((entry) => entry.id === 'tank')).toMatchObject({ survived: true, damageTaken: 0 });
    expect(result.eventLog.filter((event) => event.type === 'attack' && (event.damage ?? 0) > 0)).toHaveLength(0);
  });

  it('an auto-hit attack lands regardless of a high target defence', () => {
    const result = runSingleTrial({
      participants: [
        participant({ id: 'sniper', name: 'Sniper', team: 'party', source: { kind: 'monster', name: 'Sniper', rank: 'E' }, currentHealth: 10, maxHealth: 10, currentStamina: 20, maxStamina: 20, actions: [{ kind: 'monsterAttack', name: 'Seeker', toHit: 'auto', damageFormula: '5', damageType: 'Normal', exertion: 1 }] }),
        participant({ id: 'tank', name: 'Tank', team: 'enemy', source: { kind: 'monster', name: 'Tank', rank: 'F' }, defense: 90, currentHealth: 5, maxHealth: 5, actions: [] }),
      ],
      maxRounds: 3,
      random: () => 0,
    });

    expect(result.winningTeam).toBe('party');
    expect(result.participants.find((entry) => entry.id === 'tank')).toMatchObject({ survived: false });
  });

  it('a high to-hit modifier overcomes defence even on a low roll', () => {
    const result = runSingleTrial({
      participants: [
        participant({ id: 'hero', name: 'Hero', team: 'party', currentHealth: 10, maxHealth: 10, currentStamina: 20, maxStamina: 20, actions: [{ kind: 'characterAbility', id: 'smite', name: 'Smite', damageFormula: '5', damageType: 'Holy', staminaCost: 1, toHitModifier: 95 }] }),
        participant({ id: 'tank', name: 'Tank', team: 'enemy', source: { kind: 'monster', name: 'Tank', rank: 'F' }, defense: 60, currentHealth: 5, maxHealth: 5, actions: [] }),
      ],
      maxRounds: 3,
      random: () => 0, // roll 1 + 95 = 96 > 60 → hit
    });

    expect(result.winningTeam).toBe('party');
    expect(result.participants.find((entry) => entry.id === 'tank')).toMatchObject({ survived: false });
  });
});

describe('runSingleTrial — target selection', () => {
  const oneShot = (random: () => number) => runSingleTrial({
    participants: [
      participant({ id: 'atk', name: 'Atk', team: 'party', actionsPerTurn: 1, currentHealth: 10, maxHealth: 10, currentStamina: 10, maxStamina: 10, actions: [{ kind: 'basicFallback', name: 'Hit', damageFormula: '3', damageType: 'Normal', staminaCost: 1, toHitModifier: 0 }] }),
      participant({ id: 'o1', name: 'O1', team: 'enemy', source: { kind: 'monster', name: 'O1', rank: 'F' }, defense: 0, currentHealth: 20, maxHealth: 20, actions: [] }),
      participant({ id: 'o2', name: 'O2', team: 'enemy', source: { kind: 'monster', name: 'O2', rank: 'F' }, defense: 0, currentHealth: 20, maxHealth: 20, actions: [] }),
    ],
    maxRounds: 1,
    random,
  });

  it('targets opponents by random selection, not always the first in the list', () => {
    // random ~0.99 selects the last opponent (index 1); random 0 selects the first (index 0).
    const last = oneShot(() => 0.99);
    expect(last.participants.find((p) => p.id === 'o2')?.damageTaken).toBeGreaterThan(0);
    expect(last.participants.find((p) => p.id === 'o1')?.damageTaken).toBe(0);

    const first = oneShot(() => 0);
    expect(first.participants.find((p) => p.id === 'o1')?.damageTaken).toBeGreaterThan(0);
    expect(first.participants.find((p) => p.id === 'o2')?.damageTaken).toBe(0);
  });
});

