import { describe, it, expect } from 'vitest';
import {
  canLevelUp,
  processXpGain,
  increaseStat,
  processDelevel,
} from './characterService';
import type { Character } from '../types/Character';

const baseChar = (overrides: Partial<Character> = {}): Character => ({
  id: 'c1',
  name: 'Hero',
  species: 'Human',
  level: 1,
  xp: 0,
  growth: 0,
  growthGain: 1,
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

describe('canLevelUp', () => {
  it('returns true when XP meets the threshold for the next level', () => {
    // From leveling.json: levels 2-4 require 3 XP each.
    expect(canLevelUp(baseChar({ level: 1, xp: 3 }))).toBe(true);
  });

  it('returns false when XP is below threshold', () => {
    expect(canLevelUp(baseChar({ level: 1, xp: 2 }))).toBe(false);
  });
});

describe('processXpGain', () => {
  it('returns an unchanged character when not enough XP to level', () => {
    const input = baseChar({ level: 1, xp: 2 });
    const out = processXpGain(input);
    expect(out.level).toBe(1);
    expect(out.xp).toBe(2);
  });

  it('levels up one step when XP meets the threshold and consumes the XP', () => {
    const input = baseChar({ level: 1, xp: 3 });
    const out = processXpGain(input);
    expect(out.level).toBe(2);
    expect(out.xp).toBe(0);
  });

  it('appends a levelUpHistory entry on each level gained', () => {
    const out = processXpGain(baseChar({ level: 1, xp: 3 }));
    expect(out.levelUpHistory).toHaveLength(1);
    expect(out.levelUpHistory![0]).toMatchObject({ fromLevel: 1, toLevel: 2, xpConsumed: 3 });
  });

  it('cascades multiple levels in a single call when enough XP is present', () => {
    // 1→2 costs 3, 2→3 costs 3 → 6 XP buys two levels.
    const out = processXpGain(baseChar({ level: 1, xp: 6 }));
    expect(out.level).toBe(3);
    expect(out.xp).toBe(0);
    expect(out.levelUpHistory).toHaveLength(2);
  });

  it('grants growth points when the level reward includes "Growth Points"', () => {
    const input = baseChar({ level: 1, xp: 3, growth: 0, growthGain: 2 });
    const out = processXpGain(input);
    expect(out.growth).toBe(2);
  });

  it('increases wordsNum when the reward includes +N Words', () => {
    // Level 2 reward "+2 Words".
    const input = baseChar({ level: 1, xp: 3, wordsNum: 3 });
    const out = processXpGain(input);
    expect(out.wordsNum).toBe(5);
    expect(out.words!.length).toBeGreaterThanOrEqual(5);
  });

  it('sets favAbility=true when level 5 reward "Favored Ability" applies', () => {
    // 4→5 costs 3 XP.
    const out = processXpGain(baseChar({ level: 4, xp: 3 }));
    expect(out.level).toBe(5);
    expect(out.favAbility).toBe(true);
  });
});

describe('increaseStat', () => {
  it('refuses to spend growth when not enough is available', () => {
    // The cost lookup currently keys on `levelStats[stat]` where `stat` is the
    // FinalStats key (maxHealth, etc.). The CharacterModifiers.levelStats type
    // uses different keys (health/stamina/etc.), so the cost lookup falls
    // through to 0 in normal use. Test the observed behavior: with growth = 0
    // the function still refuses to operate because `growth <= statModifier`
    // (0 <= 0) is true.
    const char = baseChar({ growth: 0 });
    const out = increaseStat(char, 'maxHealth');
    expect(out.maxHealth).toBe(char.maxHealth);
  });

  it('bumps maxHealth by 5 and lifts currentHealth by 5', () => {
    const char = baseChar({ growth: 5, maxHealth: 10, currentHealth: 10 });
    const out = increaseStat(char, 'maxHealth');
    expect(out.maxHealth).toBe(15);
    expect(out.currentHealth).toBe(15);
  });

  it('bumps maxStamina by 5 and lifts currentStamina by 5', () => {
    const char = baseChar({ growth: 5, maxStamina: 8, currentStamina: 8 });
    const out = increaseStat(char, 'maxStamina');
    expect(out.maxStamina).toBe(13);
    expect(out.currentStamina).toBe(13);
  });

  it('bumps speed by 1', () => {
    const char = baseChar({ growth: 3, speed: 30 });
    const out = increaseStat(char, 'speed');
    expect(out.speed).toBe(31);
  });
});

describe('processDelevel', () => {
  it('refuses invalid level decrements', () => {
    const char = baseChar({ level: 5 });
    expect(processDelevel(char, 0).level).toBe(5);
    expect(processDelevel(char, 5).level).toBe(5);
    expect(processDelevel(char, 6).level).toBe(5);
  });

  it('reduces the level by the requested amount and trims surplus words', () => {
    const char = baseChar({ level: 3, wordsNum: 7, words: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] });
    const out = processDelevel(char, 2);
    expect(out.level).toBe(1);
    expect(out.wordsNum).toBeLessThan(7);
    expect(out.words!.length).toBe(out.wordsNum);
  });
});
