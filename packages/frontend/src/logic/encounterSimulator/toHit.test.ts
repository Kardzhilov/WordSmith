import { describe, expect, it } from 'vitest';
import { resolveHit } from './toHit';

describe('resolveHit', () => {
  it('hits when d100 + modifier is strictly greater than the target defence', () => {
    // roll 70 + 30 = 100 > 40 → hit (mirrors the rules example: 96 vs 40)
    expect(resolveHit({ toHitModifier: 30, targetDefense: 40, rollD100: () => 70 }).hit).toBe(true);
  });

  it('misses when d100 + modifier is less than or equal to the target defence', () => {
    expect(resolveHit({ toHitModifier: 0, targetDefense: 65, rollD100: () => 65 }).hit).toBe(false); // equal -> miss
    expect(resolveHit({ toHitModifier: 5, targetDefense: 65, rollD100: () => 40 }).hit).toBe(false); // 45 <= 65
  });

  it('applies a negative modifier', () => {
    expect(resolveHit({ toHitModifier: -20, targetDefense: 50, rollD100: () => 60 }).hit).toBe(false); // 40 <= 50
    expect(resolveHit({ toHitModifier: -20, targetDefense: 50, rollD100: () => 80 }).hit).toBe(true); // 60 > 50
  });

  it('auto-hits regardless of roll or defence', () => {
    expect(resolveHit({ toHitModifier: 0, autoHit: true, targetDefense: 999, rollD100: () => 1 }).hit).toBe(true);
  });

  it('derives a 1-100 roll from a [0,1) random source', () => {
    expect(resolveHit({ toHitModifier: 0, targetDefense: 0, random: () => 0 }).roll).toBe(1);
    expect(resolveHit({ toHitModifier: 0, targetDefense: 0, random: () => 0.999999 }).roll).toBe(100);
  });

  it('reports the roll and the modified total', () => {
    const result = resolveHit({ toHitModifier: 12, targetDefense: 50, rollD100: () => 45 });
    expect(result).toMatchObject({ roll: 45, total: 57, hit: true });
  });
});
