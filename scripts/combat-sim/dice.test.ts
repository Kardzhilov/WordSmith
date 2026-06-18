import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { parseDice, averageDice, rollDice, parseToHit } from './dice.js';

describe('combat-sim/dice (smoke)', () => {
  describe('parseDice', () => {
    it('parses NdM+K notation', () => {
      expect(parseDice('2d6+3')).toEqual({ count: 2, sides: 6, modifier: 3 });
      expect(parseDice('1d20')).toEqual({ count: 1, sides: 20, modifier: 0 });
      expect(parseDice('3d8-2')).toEqual({ count: 3, sides: 8, modifier: -2 });
    });

    it('parses bare integer as pure modifier', () => {
      expect(parseDice('5')).toEqual({ count: 0, sides: 0, modifier: 5 });
      expect(parseDice('-3')).toEqual({ count: 0, sides: 0, modifier: -3 });
    });

    it('returns null for non-deterministic placeholders', () => {
      expect(parseDice('auto')).toBeNull();
      expect(parseDice('variable')).toBeNull();
      expect(parseDice('instant death')).toBeNull();
    });

    it('returns null for unparsable strings', () => {
      expect(parseDice('not-dice')).toBeNull();
    });
  });

  describe('averageDice', () => {
    it('computes the analytic average of NdM+K', () => {
      // 2d6+3 → 2 * 3.5 + 3 = 10
      expect(averageDice('2d6+3')).toBe(10);
      // 1d20 → 10.5
      expect(averageDice('1d20')).toBe(10.5);
      // bare modifier → modifier
      expect(averageDice('5')).toBe(5);
      // unparsable → 0
      expect(averageDice('xxx')).toBe(0);
    });
  });

  describe('rollDice', () => {
    beforeEach(() => {
      vi.spyOn(Math, 'random').mockReturnValue(0); // floor(0 * sides) + 1 = 1 per die
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('is deterministic under a mocked Math.random and clamps at zero', () => {
      expect(rollDice('2d6+3')).toBe(2 + 3); // 1 + 1 + 3
      expect(rollDice('1d20')).toBe(1);
      expect(rollDice('1d4-100')).toBe(0); // clamped to 0
    });

    it('returns 0 for non-deterministic placeholders', () => {
      expect(rollDice('auto')).toBe(0);
    });
  });

  describe('parseToHit', () => {
    it('parses auto, integer, signed modifier, and NdM+K forms', () => {
      expect(parseToHit('auto')).toEqual({ modifier: 0, autoHit: true });
      expect(parseToHit('+3')).toEqual({ modifier: 3, autoHit: false });
      expect(parseToHit('5')).toEqual({ modifier: 5, autoHit: false });
      expect(parseToHit('1d20+4')).toEqual({ modifier: 4, autoHit: false });
      expect(parseToHit('1d20')).toEqual({ modifier: 0, autoHit: false });
      expect(parseToHit('garbage')).toEqual({ modifier: 0, autoHit: false });
    });
  });
});
