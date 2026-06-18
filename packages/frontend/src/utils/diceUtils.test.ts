import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { parseDice, parseToHit, rollDiceDetailed } from './diceUtils';

describe('parseDice', () => {
  it('parses NdM+K notation', () => {
    expect(parseDice('2d6+3')).toEqual({ count: 2, sides: 6, modifier: 3 });
    expect(parseDice('1d20')).toEqual({ count: 1, sides: 20, modifier: 0 });
    expect(parseDice('3d8-2')).toEqual({ count: 3, sides: 8, modifier: -2 });
  });
  it('parses bare integers as pure modifier', () => {
    expect(parseDice('5')).toEqual({ count: 0, sides: 0, modifier: 5 });
    expect(parseDice('-3')).toEqual({ count: 0, sides: 0, modifier: -3 });
  });
  it('returns null for non-deterministic placeholders', () => {
    expect(parseDice('auto')).toBeNull();
    expect(parseDice('variable')).toBeNull();
    expect(parseDice('instant death')).toBeNull();
  });
  it('returns null for garbage strings', () => {
    expect(parseDice('not-dice')).toBeNull();
  });
});

describe('parseToHit', () => {
  it('parses auto, signed modifier, plain integer, and NdM+K forms', () => {
    expect(parseToHit('auto')).toEqual({ modifier: 0, autoHit: true });
    expect(parseToHit('+3')).toEqual({ modifier: 3, autoHit: false });
    expect(parseToHit('5')).toEqual({ modifier: 5, autoHit: false });
    expect(parseToHit('1d20+4')).toEqual({ modifier: 4, autoHit: false });
    expect(parseToHit('garbage')).toEqual({ modifier: 0, autoHit: false });
  });
});

describe('rollDiceDetailed (deterministic via mocked Math.random)', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns null for unparsable input', () => {
    expect(rollDiceDetailed('garbage', 'label')).toBeNull();
  });

  it('treats bare integers as flat values (no rolls)', () => {
    const r = rollDiceDetailed('5', 'flat', 0, 2);
    expect(r).not.toBeNull();
    expect(r!.rolls).toEqual([]);
    expect(r!.total).toBe(5 + 2);
  });

  it('rolls NdM dice deterministically (Math.random=0 → all 1s)', () => {
    const r = rollDiceDetailed('2d6+3', 'attack');
    expect(r).not.toBeNull();
    expect(r!.rolls).toEqual([1, 1]);
    expect(r!.total).toBe(1 + 1 + 3);
    expect(r!.isPercentile).toBe(false);
  });

  it('flags percentile rolls (1d100)', () => {
    const r = rollDiceDetailed('1d100', 'percentile');
    expect(r!.isPercentile).toBe(true);
  });

  it('adds extraDice to the dice count and applies flatBonus', () => {
    const r = rollDiceDetailed('1d6', 'add', 2, 5);
    expect(r!.rolls).toHaveLength(3);
    expect(r!.total).toBe(3 + 5);
  });
});
