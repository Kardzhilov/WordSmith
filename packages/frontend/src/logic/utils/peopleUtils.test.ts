import { describe, it, expect, beforeEach } from 'vitest';
import {
  loadPeopleData,
  savePeopleData,
  createNPC,
  saveNPC,
  deleteNPC,
  createParty,
  saveParty,
  deleteParty,
  generateRandomNPC,
} from './peopleUtils';
import type { PeopleData } from '../../types/People';

beforeEach(() => {
  localStorage.clear();
});

describe('loadPeopleData / savePeopleData', () => {
  it('returns empty data when storage is empty', async () => {
    await expect(loadPeopleData()).resolves.toEqual({ npcs: [], parties: [] });
  });

  it('returns empty data on malformed JSON', async () => {
    localStorage.setItem('wordsmith_people_data', '{not json');
    await expect(loadPeopleData()).resolves.toEqual({ npcs: [], parties: [] });
  });

  it('round-trips an NPC through save → load', async () => {
    const npc = createNPC('Aryn', 'Elf', 'tall');
    await savePeopleData({ npcs: [npc], parties: [] });
    const loaded = await loadPeopleData();
    expect(loaded.npcs).toEqual([npc]);
  });
});

describe('NPC CRUD', () => {
  it('createNPC populates id and timestamps', () => {
    const npc = createNPC('A', 'Human', 'desc');
    expect(npc.id).toMatch(/[0-9a-f-]{36}/);
    expect(npc.createdAt).toBeTruthy();
    expect(npc.updatedAt).toBeTruthy();
  });

  it('saveNPC inserts a new NPC then updates by id', () => {
    let data: PeopleData = { npcs: [], parties: [] };
    const npc = createNPC('A', 'Human', 'desc');
    data = saveNPC(data, npc);
    expect(data.npcs).toHaveLength(1);
    data = saveNPC(data, { ...npc, name: 'A2' });
    expect(data.npcs).toHaveLength(1);
    expect(data.npcs[0].name).toBe('A2');
  });

  it('deleteNPC removes by id', () => {
    const a = createNPC('A', 'Human', '');
    const b = createNPC('B', 'Elf', '');
    expect(deleteNPC({ npcs: [a, b], parties: [] }, a.id).npcs).toEqual([b]);
  });
});

describe('Party CRUD', () => {
  it('createParty initialises empty members', () => {
    const p = createParty('Crew');
    expect(p.members).toEqual([]);
    expect(p.id).toMatch(/[0-9a-f-]{36}/);
  });

  it('saveParty inserts and updates by id', () => {
    const p = createParty('Crew');
    let data: PeopleData = { npcs: [], parties: [] };
    data = saveParty(data, p);
    expect(data.parties).toHaveLength(1);
    data = saveParty(data, { ...p, name: 'Crew2' });
    expect(data.parties).toHaveLength(1);
    expect(data.parties[0].name).toBe('Crew2');
  });

  it('deleteParty removes by id', () => {
    const a = createParty('A');
    const b = createParty('B');
    expect(deleteParty({ npcs: [], parties: [a, b] }, a.id).parties).toEqual([b]);
  });
});

describe('generateRandomNPC', () => {
  it('includes location text when supplied', async () => {
    const npc = await generateRandomNPC('Riverdale');
    expect(npc.description).toContain('Riverdale');
  });
  it('omits location text when no location is given', async () => {
    const npc = await generateRandomNPC();
    expect(npc.description).not.toContain('from');
  });
});
