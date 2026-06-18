import { describe, it, expect, beforeEach } from 'vitest';
import {
  loadCampaignsData,
  saveSingleCampaign,
  createCampaign,
  endSession,
  updateSessionNotes,
  toggleSessionCollapse,
  updateCurrentSessionNotes,
  getLastAccessedCampaign,
  deleteCampaign,
} from './campaignUtils';

beforeEach(() => localStorage.clear());

describe('loadCampaignsData', () => {
  it('returns [] for empty / malformed / non-array storage', async () => {
    await expect(loadCampaignsData()).resolves.toEqual([]);
    localStorage.setItem('wordsmith_campaigns', '{not json');
    await expect(loadCampaignsData()).resolves.toEqual([]);
    localStorage.setItem('wordsmith_campaigns', JSON.stringify({}));
    await expect(loadCampaignsData()).resolves.toEqual([]);
  });
});

describe('saveSingleCampaign + deleteCampaign', () => {
  it('inserts then updates a campaign in place', async () => {
    const c = createCampaign('Chapter 1');
    await saveSingleCampaign(c);
    await saveSingleCampaign({ ...c, name: 'Chapter 1 (revised)' });
    const loaded = await loadCampaignsData();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].name).toBe('Chapter 1 (revised)');
  });

  it('deleteCampaign removes by id', async () => {
    const a = createCampaign('A');
    const b = createCampaign('B');
    await saveSingleCampaign(a);
    await saveSingleCampaign(b);
    await deleteCampaign(a.id);
    const loaded = await loadCampaignsData();
    expect(loaded.map((c) => c.id)).toEqual([b.id]);
  });
});

describe('endSession', () => {
  it('is a no-op when notes are blank', () => {
    const c = createCampaign('A');
    expect(endSession(c)).toEqual(c);
  });

  it('archives current notes, increments nextSessionId, and clears current notes', () => {
    const c = { ...createCampaign('A'), currentSessionNotes: 'hello' };
    const out = endSession(c);
    expect(out.sessions[0].notes).toBe('hello');
    expect(out.sessions[0].isCollapsed).toBe(true);
    expect(out.nextSessionId).toBe(c.nextSessionId + 1);
    expect(out.currentSessionNotes).toBe('');
  });
});

describe('updateSessionNotes / toggleSessionCollapse / updateCurrentSessionNotes', () => {
  it('updateSessionNotes replaces notes only for the matching session id', () => {
    const c = endSession({ ...createCampaign('A'), currentSessionNotes: 'first' });
    const out = updateSessionNotes(c, c.sessions[0].id, 'edited');
    expect(out.sessions[0].notes).toBe('edited');
  });

  it('toggleSessionCollapse flips isCollapsed for the matching session id', () => {
    const c = endSession({ ...createCampaign('A'), currentSessionNotes: 'first' });
    const before = c.sessions[0].isCollapsed;
    expect(toggleSessionCollapse(c, c.sessions[0].id).sessions[0].isCollapsed).toBe(!before);
  });

  it('updateCurrentSessionNotes replaces draft notes', () => {
    const c = createCampaign('A');
    expect(updateCurrentSessionNotes(c, 'draft').currentSessionNotes).toBe('draft');
  });
});

describe('getLastAccessedCampaign', () => {
  it('returns null for empty input', () => {
    expect(getLastAccessedCampaign([])).toBeNull();
  });

  it('returns the most recently accessed campaign', () => {
    const a = { ...createCampaign('A'), lastAccessed: '2024-01-01T00:00:00Z' };
    const b = { ...createCampaign('B'), lastAccessed: '2025-01-01T00:00:00Z' };
    const c = { ...createCampaign('C'), lastAccessed: '2023-01-01T00:00:00Z' };
    expect(getLastAccessedCampaign([a, b, c])?.id).toBe(b.id);
  });
});
