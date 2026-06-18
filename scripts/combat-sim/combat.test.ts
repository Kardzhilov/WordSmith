import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  applyDamage,
  tickStatusEffects,
  isIncapacitated,
  performDeathSave,
  resolveAttack,
} from './combat.js';
import type { SimCombatant, SimAttack } from './types.js';

const baseCombatant = (overrides: Partial<SimCombatant> = {}): SimCombatant => ({
  name: 'A',
  side: 'party',
  sourceType: 'character',
  maxHealth: 30,
  currentHealth: 30,
  baseDefense: 10,
  armorDefense: 0,
  shieldDefense: 0,
  defense: 10,
  maxStamina: 30,
  currentStamina: 30,
  speed: 30,
  level: 1,
  regenerationRate: 5,
  hasShield: false,
  attacks: [],
  specialAbilities: [],
  status: 'active',
  deathSaveSuccesses: 0,
  deathSaveFailures: 0,
  consecutiveFailures: 0,
  isDefending: false,
  caughtBreathLastTurn: false,
  statusEffects: [],
  restCheck: 0,
  baseRestCheck: 0,
  currentRestCheck: 0,
  monsterActions: 0,
  exhaustionIncrement: 0,
  turnsElapsed: 0,
  channelingStoneModifier: 0,
  ...overrides,
});

describe('combat-sim/combat.applyDamage', () => {
  it('no-ops for non-positive amounts', () => {
    const c = baseCombatant({ currentHealth: 20 });
    expect(applyDamage(c, 0)).toEqual({ knockedOut: false, killed: false });
    expect(c.currentHealth).toBe(20);
    expect(applyDamage(c, -5)).toEqual({ knockedOut: false, killed: false });
    expect(c.currentHealth).toBe(20);
  });

  it('reduces HP when alive and active', () => {
    const c = baseCombatant({ currentHealth: 20 });
    const r = applyDamage(c, 5);
    expect(r).toEqual({ knockedOut: false, killed: false });
    expect(c.currentHealth).toBe(15);
  });

  it('characters drop to unconscious at 0 HP', () => {
    const c = baseCombatant({ currentHealth: 5, sourceType: 'character' });
    const r = applyDamage(c, 10);
    expect(r.knockedOut).toBe(true);
    expect(r.killed).toBe(false);
    expect(c.status).toBe('unconscious');
    expect(c.currentHealth).toBe(0);
  });

  it('monsters die at 0 HP', () => {
    const c = baseCombatant({ currentHealth: 5, sourceType: 'monster' });
    const r = applyDamage(c, 10);
    expect(r.killed).toBe(true);
    expect(c.status).toBe('dead');
  });

  it('damage to an unconscious or stable combatant kills', () => {
    const c = baseCombatant({ currentHealth: 0, status: 'unconscious' });
    const r = applyDamage(c, 1);
    expect(r.killed).toBe(true);
    expect(c.status).toBe('dead');
    const s = baseCombatant({ currentHealth: 1, status: 'stable' });
    const r2 = applyDamage(s, 1);
    expect(r2.killed).toBe(true);
    expect(s.status).toBe('dead');
  });
});

describe('combat-sim/combat.tickStatusEffects', () => {
  it('decrements timed effects and removes those that hit 0', () => {
    const c = baseCombatant({
      statusEffects: [
        { name: 'bleed', remainingRounds: 1 },
        { name: 'poison', remainingRounds: 2 },
      ],
    });
    tickStatusEffects(c);
    expect(c.statusEffects).toEqual([{ name: 'poison', remainingRounds: 1 }]);
  });
  it('keeps indefinite (-1) effects', () => {
    const c = baseCombatant({
      statusEffects: [{ name: 'cursed', remainingRounds: -1 }],
    });
    tickStatusEffects(c);
    expect(c.statusEffects).toEqual([{ name: 'cursed', remainingRounds: -1 }]);
  });
});

describe('combat-sim/combat.isIncapacitated', () => {
  it('detects each named incapacitating effect (case-insensitive)', () => {
    for (const name of ['stun', 'SLEEP', 'Immobilize', 'frightened']) {
      const c = baseCombatant({ statusEffects: [{ name, remainingRounds: 1 }] });
      expect(isIncapacitated(c)).toBe(true);
    }
  });
  it('returns false for unrelated effects', () => {
    const c = baseCombatant({ statusEffects: [{ name: 'bleed', remainingRounds: 1 }] });
    expect(isIncapacitated(c)).toBe(false);
  });
});

describe('combat-sim/combat.performDeathSave (deterministic via mocked Math.random)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('does nothing when the combatant is not unconscious / stable', () => {
    const c = baseCombatant({ status: 'active' });
    expect(performDeathSave(c)).toMatch(/not unconscious/);
  });

  it('stabilizes after one success (regenerationRate threshold)', () => {
    // rollD10 = floor(Math.random()*10)+1. Force Math.random()=0 → roll=1.
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const c = baseCombatant({ status: 'unconscious', regenerationRate: 5 });
    performDeathSave(c);
    expect(c.status).toBe('stable');
    expect(c.deathSaveSuccesses).toBe(1);
  });

  it('regains consciousness after 3 successes from stable', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const c = baseCombatant({
      status: 'stable',
      regenerationRate: 5,
      deathSaveSuccesses: 2,
    });
    performDeathSave(c);
    expect(c.status).toBe('active');
    expect(c.currentHealth).toBe(1);
  });

  it('marks dead after 10 consecutive failures', () => {
    // Math.random()=0.999 → roll=10. With threshold=5 → failure.
    vi.spyOn(Math, 'random').mockReturnValue(0.999);
    const c = baseCombatant({
      status: 'unconscious',
      regenerationRate: 5,
      consecutiveFailures: 9,
    });
    performDeathSave(c);
    expect(c.status).toBe('dead');
  });
});

describe('combat-sim/combat.resolveAttack', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(0.999); // rollD100 → 100, rollDice → max
  });
  afterEach(() => vi.restoreAllMocks());

  const attack: SimAttack = {
    name: 'Slash',
    hitModifier: 0,
    autoHit: false,
    damage: '1d6',
    cost: 3,
    target: 'Single',
    range: 'Melee',
  };

  it('autoHit attack bypasses the roll', () => {
    const t = baseCombatant({ defense: 100 });
    const out = resolveAttack(baseCombatant(), t, { ...attack, autoHit: true });
    expect(out.hit).toBe(true);
    expect(out.roll).toBe(100);
  });

  it('hits when (rollD100 + hitModifier) ≥ effective defense', () => {
    // 0.999 ⇒ roll 100. defense 10 ⇒ hit. damage 1d6 with random 0.999 ⇒ 6.
    const t = baseCombatant({ defense: 10 });
    const out = resolveAttack(baseCombatant(), t, attack);
    expect(out.hit).toBe(true);
    expect(out.damageDealt).toBe(6);
  });

  it('misses when defense is unreachable', () => {
    const t = baseCombatant({ defense: 200 });
    const out = resolveAttack(baseCombatant(), t, attack);
    expect(out.hit).toBe(false);
    expect(out.damageDealt).toBe(0);
  });

  it('a defending combatant with no shield gains +10 effective defense', () => {
    const t = baseCombatant({ defense: 100, isDefending: true, hasShield: false });
    const out = resolveAttack(baseCombatant(), t, attack);
    expect(out.targetDefense).toBe(110);
  });

  it('a defending combatant with a shield gains shieldDefense * 2 effective defense', () => {
    const t = baseCombatant({
      defense: 100,
      isDefending: true,
      hasShield: true,
      shieldDefense: 5,
    });
    const out = resolveAttack(baseCombatant(), t, attack);
    expect(out.targetDefense).toBe(110);
  });

  it('weakness status subtracts 10 effective defense', () => {
    const t = baseCombatant({
      defense: 100,
      statusEffects: [{ name: 'weakness', remainingRounds: 1 }],
    });
    const out = resolveAttack(baseCombatant(), t, attack);
    expect(out.targetDefense).toBe(90);
  });
});
