import { describe, it, expect } from 'vitest';
import {
  calculateFinalStats,
  updateCharacterShieldStatus,
  updateProficientWeapons,
  getShieldDefenseBonus,
} from './characterStatsUtils';
import type { Character } from '../types/Character';
import type { Item } from '../types/Item';

const baseChar = (overrides: Partial<Character> = {}): Character => ({
  id: 'c1',
  name: 'Hero',
  species: 'Human',
  level: 1,
  xp: 0,
  growth: 0,
  growthGain: 0,
  age: 25,
  currentHealth: 10,
  maxHealth: 10,
  defense: 0,
  regenerationRate: 0,
  currentStamina: 10,
  maxStamina: 10,
  speed: 30,
  shield: false,
  words: ['', '', ''],
  wordsNum: 3,
  favAbility: false,
  interjections: 0,
  vitalityChecks: [],
  ...overrides,
});

const armor = (
  type: 'light' | 'medium' | 'heavy',
  defense: number,
  maxExistingDefense: number | '*' = '*',
): Item => ({
  name: `${type} armor`,
  carrying: true,
  worn: true,
  isArmor: true,
  armorStats: { type, defense, maxExistingDefense },
});

const shieldItem = (defense: number): Item => ({
  name: 'shield',
  carrying: true,
  worn: true,
  isShield: true,
  shieldStats: { defense },
});

describe('calculateFinalStats', () => {
  it('adds character modifiers to base stats', () => {
    const c = baseChar({
      maxHealth: 10,
      defense: 2,
      regenerationRate: 1,
      maxStamina: 8,
      speed: 30,
      modifiers: { maxHealth: 5, defense: 1, regenerationRate: 2, maxStamina: 3, speed: 5 },
    });
    expect(calculateFinalStats(c)).toEqual({
      maxHealth: 15,
      defense: 3,
      regenerationRate: 3,
      maxStamina: 11,
      speed: 35,
    });
  });

  it('light armor adds defense on top of base', () => {
    const c = baseChar({ defense: 2, inventory: [armor('light', 4)] });
    expect(calculateFinalStats(c).defense).toBe(2 + 4);
  });

  it('medium armor caps existing defense at maxExistingDefense, then adds armor defense', () => {
    const c = baseChar({ defense: 10, inventory: [armor('medium', 4, 5)] });
    expect(calculateFinalStats(c).defense).toBe(5 + 4);
  });

  it('heavy armor caps existing defense at maxExistingDefense, then adds armor defense', () => {
    const c = baseChar({ defense: 10, inventory: [armor('heavy', 6, 2)] });
    expect(calculateFinalStats(c).defense).toBe(2 + 6);
  });

  it('adds worn shield defense on top of armor', () => {
    const c = baseChar({ defense: 2, inventory: [armor('light', 4), shieldItem(3)] });
    expect(calculateFinalStats(c).defense).toBe(2 + 4 + 3);
  });
});

describe('updateCharacterShieldStatus', () => {
  it('sets shield=true when a worn shield is present', () => {
    expect(updateCharacterShieldStatus(baseChar({ shield: false, inventory: [shieldItem(3)] })).shield).toBe(true);
  });
  it('sets shield=false when no worn shield is present', () => {
    expect(updateCharacterShieldStatus(baseChar({ shield: true, inventory: [] })).shield).toBe(false);
  });
});

describe('updateProficientWeapons', () => {
  it('replaces matching proficient weapon with the worn stats; preserves unrelated entries', () => {
    const c = baseChar({
      proficientWeapons: [
        { name: 'OldSword', hit: 1, damage: '1d6' },
        { name: 'Bow', hit: 2, damage: '1d8' },
      ],
      inventory: [
        {
          name: 'Bow',
          carrying: true,
          worn: true,
          isWeapon: true,
          weaponStats: { hit: 5, damage: '1d10', description: 'fancy' },
        },
      ],
    });
    const out = updateProficientWeapons(c);
    const bow = out.proficientWeapons!.find((w) => w.name === 'Bow');
    expect(bow).toMatchObject({ hit: 5, damage: '1d10' });
    expect(out.proficientWeapons!.find((w) => w.name === 'OldSword')).toBeDefined();
  });
});

describe('getShieldDefenseBonus', () => {
  it('returns the worn shield defense', () => {
    expect(getShieldDefenseBonus(baseChar({ inventory: [shieldItem(7)] }))).toBe(7);
  });
  it('returns 0 when no shield is worn', () => {
    expect(getShieldDefenseBonus(baseChar({ inventory: [] }))).toBe(0);
  });
});
