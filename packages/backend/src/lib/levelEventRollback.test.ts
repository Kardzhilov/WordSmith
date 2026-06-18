import { describe, it, expect } from 'vitest';
import type { CharacterLevelEvent } from '@prisma/client';
import { buildRollbackUpdate, selectRemovedEvents } from './levelEventRollback.js';

describe('buildRollbackUpdate', () => {
  it('returns empty for null / non-object snapshots', () => {
    expect(buildRollbackUpdate(null)).toEqual({});
    expect(buildRollbackUpdate(undefined)).toEqual({});
    expect(buildRollbackUpdate('nope')).toEqual({});
    expect(buildRollbackUpdate(42)).toEqual({});
  });

  it('keeps only whitelisted character fields', () => {
    const update = buildRollbackUpdate({
      level: 3,
      xp: 0,
      growth: 5,
      // Not on the whitelist — must be dropped.
      id: 'should-not-leak',
      userId: 'should-not-leak',
      name: 'mallory',
    });
    expect(update).toEqual({ level: 3, xp: 0, growth: 5 });
  });

  it('preserves complex JSON values verbatim', () => {
    const modifiers = { levelStats: { growthGainedAsBonus: { amount: 4 } } };
    const words = ['fire', 'ice', 'wind'];
    const update = buildRollbackUpdate({ modifiers, words, wordsNum: 3 });
    expect(update.modifiers).toBe(modifiers);
    expect(update.words).toBe(words);
    expect(update.wordsNum).toBe(3);
  });
});

describe('selectRemovedEvents', () => {
  const evt = (sequence: number): CharacterLevelEvent =>
    ({ id: `e${sequence}`, sequence } as unknown as CharacterLevelEvent);

  it('returns events with sequence >= target, most recent first', () => {
    const events = [evt(1), evt(2), evt(3), evt(4)];
    const removed = selectRemovedEvents(events, 2);
    expect(removed.map((e) => e.sequence)).toEqual([4, 3, 2]);
  });

  it('returns just the target when it is the latest event', () => {
    const events = [evt(1), evt(2), evt(3)];
    expect(selectRemovedEvents(events, 3).map((e) => e.sequence)).toEqual([3]);
  });

  it('returns empty when target sequence exceeds all events', () => {
    expect(selectRemovedEvents([evt(1)], 99)).toEqual([]);
  });
});
