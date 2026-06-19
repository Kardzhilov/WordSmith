import { describe, expect, it } from 'vitest';
import { resolveDamage } from './damage';
import type { SimulationParticipant } from './types';

const target = (overrides: Partial<SimulationParticipant> = {}): SimulationParticipant => ({
  id: 'target-1',
  name: 'Target',
  team: 'enemy',
  source: { kind: 'monster', name: 'Target', rank: 'F' },
  maxHealth: 30,
  currentHealth: 30,
  maxStamina: 10,
  currentStamina: 10,
  defense: 3,
  regenerationRate: 0,
  speed: 10,
  actionsPerTurn: 1,
  immunities: [],
  weaknesses: [],
  resistances: [],
  actions: [],
  ...overrides,
});

describe('resolveDamage', () => {
  it('applies resistance and weakness multipliers without reducing by defence', () => {
    expect(resolveDamage({ formula: '10', damageType: 'Fire', target: target({ resistances: ['Fire'] }) }).damage).toBe(5);
    expect(resolveDamage({ formula: '10', damageType: 'Ice', target: target({ weaknesses: ['Ice'] }) }).damage).toBe(20);
  });

  it('ignores the target defence (defence gates to-hit, not damage)', () => {
    expect(resolveDamage({ formula: '10', target: target({ defense: 9 }) }).damage).toBe(10);
    expect(resolveDamage({ formula: '10', target: target({ defense: 80 }) }).damage).toBe(10);
  });

  it('applies immunity as zero matching damage', () => {
    const result = resolveDamage({ formula: '10', damageType: 'Poison', target: target({ immunities: ['Poison'] }) });

    expect(result.damage).toBe(0);
    expect(result.capabilityGaps).toEqual([]);
  });

  it('defaults absent damage type to Normal', () => {
    const result = resolveDamage({ formula: '8', target: target() });

    expect(result.damage).toBe(8);
    expect(result.damageType).toBe('Normal');
  });

  it('parses simple dice expressions deterministically with an injected roller', () => {
    const rolls = [4, 2];
    const result = resolveDamage({
      formula: '2d6+3',
      target: target(),
      rollDie: (sides) => {
        expect(sides).toBe(6);
        return rolls.shift() ?? 1;
      },
    });

    expect(result.damage).toBe(9);
  });

  it('uses a supplied seeded random source when no explicit die roller is provided', () => {
    const result = resolveDamage({
      formula: '1d6',
      target: target({ defense: 0 }),
      random: () => 0,
    });

    expect(result.damage).toBe(1);
  });

  it('returns zero damage and a capability gap for unparseable formulas', () => {
    const result = resolveDamage({ formula: '(1d8 to 1d12)', target: target() });

    expect(result.damage).toBe(0);
    expect(result.capabilityGaps).toEqual([
      expect.objectContaining({ code: 'unsupportedDamageFormula', participantId: 'target-1' }),
    ]);
  });
});