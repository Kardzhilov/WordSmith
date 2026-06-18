import { describe, it, expect, vi, afterEach } from 'vitest';
import { rankUpParty } from './partyRankUp';
import type { Party } from '../types/Party';

const baseParty = (overrides: Partial<Party> = {}): Party => ({
  id: 'p1',
  name: 'Alpha',
  description: '',
  rank: 'F',
  credits: 0,
  createdBy: 'gm',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  members: [],
  quests: [],
  loot: [],
  notes: '',
  questsCompleted: 5,
  rankProgress: 9,
  ...overrides,
});

describe('logic/partyRankUp.rankUpParty', () => {
  afterEach(() => vi.useRealTimers());

  it('advances rank one step along F→E→D→C→B→A→S', () => {
    expect(rankUpParty(baseParty({ rank: 'F' })).rank).toBe('E');
    expect(rankUpParty(baseParty({ rank: 'E' })).rank).toBe('D');
    expect(rankUpParty(baseParty({ rank: 'D' })).rank).toBe('C');
    expect(rankUpParty(baseParty({ rank: 'C' })).rank).toBe('B');
    expect(rankUpParty(baseParty({ rank: 'B' })).rank).toBe('A');
    expect(rankUpParty(baseParty({ rank: 'A' })).rank).toBe('S');
  });

  it('returns the party unchanged at S', () => {
    const p = baseParty({ rank: 'S' });
    expect(rankUpParty(p)).toBe(p);
  });

  it('returns the party unchanged when rank is unknown', () => {
    const p = baseParty({ rank: 'Z' as Party['rank'] });
    expect(rankUpParty(p)).toBe(p);
  });

  it('resets questsCompleted and rankProgress and bumps updatedAt on rank-up', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2025-06-15T12:00:00Z'));
    const out = rankUpParty(
      baseParty({
        rank: 'F',
        questsCompleted: 7,
        rankProgress: 9,
        updatedAt: '2024-01-01T00:00:00Z',
      }),
    );
    expect(out.questsCompleted).toBe(0);
    expect(out.rankProgress).toBe(0);
    expect(out.updatedAt).toBe('2025-06-15T12:00:00.000Z');
  });
});
