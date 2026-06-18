import { describe, it, expect } from 'vitest';
import {
  calculateThreatLevel,
  DEFAULT_THREAT_CONFIG,
  type MonsterForThreatCalculation,
  type ThreatCalculationConfig,
} from './threatCalculation';
import threatConfigJson from '../../data/threatConfig.json';

const minimalMonster = (
  overrides: Partial<MonsterForThreatCalculation> = {},
): MonsterForThreatCalculation => ({
  health: 0,
  defense: 0,
  actions: 0,
  speed: 0,
  attacks: [],
  immunities: [],
  size: 'Average',
  rank: 'E',
  ...overrides,
});

describe('logic/utils/threatCalculation', () => {
  it('DEFAULT_THREAT_CONFIG mirrors threatConfig.json', () => {
    expect(DEFAULT_THREAT_CONFIG).toEqual(threatConfigJson);
  });

  it('clamps to a minimum of 1 for an empty monster', () => {
    expect(calculateThreatLevel(minimalMonster())).toBe(1);
  });

  it('adds health * healthWeight', () => {
    const expected = Math.max(1, Math.round(100 * DEFAULT_THREAT_CONFIG.healthWeight));
    expect(calculateThreatLevel(minimalMonster({ health: 100 }))).toBe(expected);
  });

  it('adds defense * defenseWeight', () => {
    const expected = Math.max(1, Math.round(50 * DEFAULT_THREAT_CONFIG.defenseWeight));
    expect(calculateThreatLevel(minimalMonster({ defense: 50 }))).toBe(expected);
  });

  it('adds actions * actionsWeight', () => {
    const expected = Math.max(1, Math.round(4 * DEFAULT_THREAT_CONFIG.actionsWeight));
    expect(calculateThreatLevel(minimalMonster({ actions: 4 }))).toBe(expected);
  });

  it('adds speed * speedWeight * speedMultiplier', () => {
    const raw = 60 * DEFAULT_THREAT_CONFIG.speedWeight * DEFAULT_THREAT_CONFIG.speedMultiplier;
    expect(calculateThreatLevel(minimalMonster({ speed: 60 }))).toBe(
      Math.max(1, Math.round(raw)),
    );
  });

  it('sums attack exertion via attackExertionMultiplier and attacksWeight', () => {
    const attacks = [{ exertion: 3 }, { exertion: 2 }];
    const attackThreat = (3 + 2) * DEFAULT_THREAT_CONFIG.attackExertionMultiplier;
    const expected = Math.max(1, Math.round(attackThreat * DEFAULT_THREAT_CONFIG.attacksWeight));
    expect(calculateThreatLevel(minimalMonster({ attacks }))).toBe(expected);
  });

  it('applies specialAbilitiesMultiplier then specialAbilitiesWeight', () => {
    const expected = Math.max(
      1,
      Math.round(
        3 *
          DEFAULT_THREAT_CONFIG.specialAbilitiesMultiplier *
          DEFAULT_THREAT_CONFIG.specialAbilitiesWeight,
      ),
    );
    expect(
      calculateThreatLevel(minimalMonster({ specialAbilities: ['a', 'b', 'c'] })),
    ).toBe(expected);
  });

  it('applies immunitiesWeight per immunity', () => {
    const expected = Math.max(1, Math.round(2 * DEFAULT_THREAT_CONFIG.immunitiesWeight));
    expect(calculateThreatLevel(minimalMonster({ immunities: ['fire', 'cold'] }))).toBe(expected);
  });

  it('resistances add via resistancesWeight', () => {
    const expected = Math.max(1, Math.round(2 * DEFAULT_THREAT_CONFIG.resistancesWeight));
    expect(calculateThreatLevel(minimalMonster({ resistances: ['poison', 'necrotic'] }))).toBe(
      expected,
    );
  });

  it('weaknesses subtract from threat but final clamp is 1', () => {
    expect(
      calculateThreatLevel(minimalMonster({ weaknesses: ['a', 'b', 'c'] })),
    ).toBeGreaterThanOrEqual(1);
  });

  it('multiplies by sizeModifiers and falls back to 1.0 for unknown sizes', () => {
    const base = minimalMonster({ actions: 4 });
    expect(calculateThreatLevel({ ...base, size: 'Colossal' })).toBeGreaterThan(
      calculateThreatLevel({ ...base, size: 'Tiny' }),
    );
    expect(calculateThreatLevel({ ...base, size: 'UnknownXYZ' })).toBe(
      calculateThreatLevel({ ...base, size: 'Average' }),
    );
  });

  it('multiplies by rankModifiers and falls back to 1.0 for unknown ranks', () => {
    const base = minimalMonster({ actions: 4 });
    expect(calculateThreatLevel({ ...base, rank: 'S' })).toBeGreaterThan(
      calculateThreatLevel({ ...base, rank: 'F' }),
    );
    expect(calculateThreatLevel({ ...base, rank: 'UnknownXYZ' })).toBe(
      calculateThreatLevel({ ...base, rank: 'E' }),
    );
  });

  it('respects an override config passed as the second argument', () => {
    const cfg: ThreatCalculationConfig = { ...DEFAULT_THREAT_CONFIG, actionsWeight: 100 };
    expect(calculateThreatLevel(minimalMonster({ actions: 1 }), cfg)).toBe(100);
  });
});
