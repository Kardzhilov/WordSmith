export interface Session {
  id: number;
  notes: string;
  timestamp: string;
  isCollapsed: boolean;
}

export interface Campaign {
  id: string;
  name: string;
  currentSessionNotes: string;
  sessions: Session[];
  lastAccessed: string;
  nextSessionId: number;
}

export interface NotesState {
  campaigns: Campaign[];
  currentCampaignId: string | null;
}
