import { v4 as uuidv4 } from 'uuid';
import type { Campaign, Session } from '../../types/Campaign';

const CAMPAIGNS_STORAGE_KEY = 'wordsmith_campaigns';

const nowIso = () => new Date().toISOString();

const loadRaw = (): Campaign[] => {
  try {
    const raw = localStorage.getItem(CAMPAIGNS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Campaign[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveRaw = (campaigns: Campaign[]) => {
  localStorage.setItem(CAMPAIGNS_STORAGE_KEY, JSON.stringify(campaigns));
};

export const loadCampaignsData = async (): Promise<Campaign[]> => loadRaw();

export const saveSingleCampaign = async (campaign: Campaign): Promise<void> => {
  const campaigns = loadRaw();
  const idx = campaigns.findIndex(c => c.id === campaign.id);
  const updated = { ...campaign, lastAccessed: nowIso() };
  if (idx >= 0) campaigns[idx] = updated;
  else campaigns.push(updated);
  saveRaw(campaigns);
};

export const createCampaign = (name: string): Campaign => ({
  id: uuidv4(),
  name,
  currentSessionNotes: '',
  sessions: [],
  lastAccessed: nowIso(),
  nextSessionId: 1,
});

export const endSession = (campaign: Campaign): Campaign => {
  const notes = campaign.currentSessionNotes.trim();
  if (!notes) return campaign;

  const session: Session = {
    id: campaign.nextSessionId,
    notes,
    timestamp: nowIso(),
    isCollapsed: true,
  };

  return {
    ...campaign,
    sessions: [session, ...campaign.sessions],
    currentSessionNotes: '',
    nextSessionId: campaign.nextSessionId + 1,
    lastAccessed: nowIso(),
  };
};

export const updateSessionNotes = (campaign: Campaign, sessionId: number, notes: string): Campaign => ({
  ...campaign,
  sessions: campaign.sessions.map(s => (s.id === sessionId ? { ...s, notes } : s)),
  lastAccessed: nowIso(),
});

export const toggleSessionCollapse = (campaign: Campaign, sessionId: number): Campaign => ({
  ...campaign,
  sessions: campaign.sessions.map(s => (s.id === sessionId ? { ...s, isCollapsed: !s.isCollapsed } : s)),
  lastAccessed: nowIso(),
});

export const updateCurrentSessionNotes = (campaign: Campaign, notes: string): Campaign => ({
  ...campaign,
  currentSessionNotes: notes,
  lastAccessed: nowIso(),
});

export const getLastAccessedCampaign = (campaigns: Campaign[]): Campaign | null => {
  if (!campaigns.length) return null;
  return [...campaigns].sort((a, b) => new Date(b.lastAccessed).getTime() - new Date(a.lastAccessed).getTime())[0];
};

export const deleteCampaign = async (campaignId: string): Promise<void> => {
  const campaigns = loadRaw().filter(c => c.id !== campaignId);
  saveRaw(campaigns);
};
