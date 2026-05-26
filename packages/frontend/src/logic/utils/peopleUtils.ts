import { v4 as uuidv4 } from 'uuid';
import type { NPC, Party, PeopleData } from '../../types/People';

const PEOPLE_STORAGE_KEY = 'wordsmith_people_data';

const nowIso = () => new Date().toISOString();

const withDefaults = (data?: Partial<PeopleData>): PeopleData => ({
  npcs: Array.isArray(data?.npcs) ? data!.npcs : [],
  parties: Array.isArray(data?.parties) ? data!.parties : [],
});

export const loadPeopleData = async (): Promise<PeopleData> => {
  try {
    const raw = localStorage.getItem(PEOPLE_STORAGE_KEY);
    if (!raw) return { npcs: [], parties: [] };
    return withDefaults(JSON.parse(raw) as Partial<PeopleData>);
  } catch {
    return { npcs: [], parties: [] };
  }
};

export const savePeopleData = async (data: PeopleData): Promise<void> => {
  localStorage.setItem(PEOPLE_STORAGE_KEY, JSON.stringify(withDefaults(data)));
};

export const createNPC = (name: string, species: string, description: string): NPC => ({
  id: uuidv4(),
  name,
  species,
  description,
  createdAt: nowIso(),
  updatedAt: nowIso(),
});

export const saveNPC = (data: PeopleData, npc: NPC): PeopleData => {
  const existing = data.npcs.findIndex(n => n.id === npc.id);
  const updatedNpc: NPC = { ...npc, updatedAt: nowIso() };

  if (existing >= 0) {
    const npcs = [...data.npcs];
    npcs[existing] = updatedNpc;
    return { ...data, npcs };
  }

  return { ...data, npcs: [...data.npcs, updatedNpc] };
};

export const deleteNPC = (data: PeopleData, npcId: string): PeopleData => ({
  ...data,
  npcs: data.npcs.filter(n => n.id !== npcId),
});

export const createParty = (name: string, description = ''): Party => ({
  id: uuidv4(),
  name,
  description,
  members: [],
  createdAt: nowIso(),
  updatedAt: nowIso(),
});

export const saveParty = (data: PeopleData, party: Party): PeopleData => {
  const existing = data.parties.findIndex(p => p.id === party.id);
  const updatedParty: Party = { ...party, updatedAt: nowIso() };

  if (existing >= 0) {
    const parties = [...data.parties];
    parties[existing] = updatedParty;
    return { ...data, parties };
  }

  return { ...data, parties: [...data.parties, updatedParty] };
};

export const deleteParty = (data: PeopleData, partyId: string): PeopleData => ({
  ...data,
  parties: data.parties.filter(p => p.id !== partyId),
});

export const generateRandomNPC = async (location?: string, _gender?: string): Promise<NPC> => {
  const species = ['Human', 'Elf', 'Dwarf', 'Beastkin'];
  const names = ['Aryn', 'Bram', 'Calia', 'Doran', 'Elen', 'Fenn'];
  const chosenSpecies = species[Math.floor(Math.random() * species.length)];
  const chosenName = names[Math.floor(Math.random() * names.length)];
  const locationText = location ? ` from ${location}` : '';

  return createNPC(
    chosenName,
    chosenSpecies,
    `A generated NPC${locationText}.`,
  );
};
