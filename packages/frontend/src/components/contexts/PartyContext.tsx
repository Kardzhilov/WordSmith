import React, { createContext, useContext, useEffect, useState, ReactNode, useRef } from 'react';
import { Party, Quest } from '../../types/Party';
import { ActiveCharacterContext } from './ActiveCharacter';
import { NativeAuthContext } from './NativeAuthContext';
import { apiRequest } from '../../services/apiClient';
import logger from '../../utils/logger';
import { PARTY_POLL_INTERVAL_MS, PARTY_MAX_POLL_ERRORS, PARTY_REFRESH_TIMEOUT_MS } from '../../config/constants';
import { addPartyToCharacter, removePartyFromCharacter } from '../../logic/utils/partyMembership';
import { rankUpParty as rankUpPartyPure } from '../../logic/partyRankUp';

// Shape of the raw party response from the REST API
interface ApiPartyResponse {
  id: string;
  name: string;
  rank: string;
  credits: number;
  notes: string | null;
  questsCompleted: number;
  rankProgress: number;
  createdById: string;
  inviteCode: string;
  createdAt: string;
  updatedAt: string;
  members: Array<{
    characterId: string;
    joinedAt: string;
    role: string;
    character: {
      name: string;
      species?: string;
      level?: number;
      xp?: number;
      currentHealth?: number;
      maxHealth?: number;
      currentStamina?: number;
      maxStamina?: number;
      defense?: number;
      regenerationRate?: number;
      speed?: number;
      words?: string[];
    };
  }>;
  gmObservers?: Array<{ id: string; userId: string; joinedAt: string; user: { id: string; displayName: string; email: string } }>;
  quests: Array<{ id: string; title: string; description: string | null; status: string; rank: string; reward: string | null; notes: string | null; points: number; createdAt: string; updatedAt: string }>;
  loot: Array<{ id: string; name: string; description: string | null; quantity: number; holderCharacterId: string | null; createdAt: string }>;
}

/** Map API party response to the frontend Party shape */
const mapApiParty = (data: ApiPartyResponse): Party => ({
  id: data.id,
  name: data.name,
  description: '',
  rank: (data.rank ?? 'F') as Party['rank'],
  credits: data.credits,
  createdBy: data.createdById,
  createdAt: data.createdAt ?? new Date().toISOString(),
  updatedAt: data.updatedAt ?? new Date().toISOString(),
  notes: data.notes ?? '',
  questsCompleted: data.questsCompleted,
  rankProgress: data.rankProgress,
  inviteCode: data.inviteCode,
  members: (data.members ?? []).map(m => ({
    id: m.characterId,
    name: m.character.name,
    species: m.character.species,
    level: m.character.level,
    joinedAt: m.joinedAt ?? new Date().toISOString(),
    role: m.role ?? 'standard',
    linkedStats: (m.character.maxHealth != null || m.character.species) ? {
      version: '1.0',
      lastUpdated: data.updatedAt ?? new Date().toISOString(),
      characterId: m.characterId,
      characterName: m.character.name,
      species: m.character.species ?? '???',
      level: m.character.level ?? 0,
      xp: m.character.xp ?? 0,
      stats: {
        health: { current: m.character.currentHealth ?? 0, max: m.character.maxHealth ?? 0 },
        stamina: { current: m.character.currentStamina ?? 0, max: m.character.maxStamina ?? 0 },
        defence: m.character.defense ?? 0,
        regen: m.character.regenerationRate ?? 0,
        speed: m.character.speed ?? 0,
      },
      words: m.character.words ?? [],
    } : null,
  })),
  gmObservers: (data.gmObservers ?? []).map(o => ({
    id: o.id,
    userId: o.userId,
    displayName: o.user.displayName,
    joinedAt: o.joinedAt ?? new Date().toISOString(),
  })),
  quests: (data.quests ?? []).map(q => ({
    id: q.id,
    title: q.title,
    description: q.description ?? '',
    status: q.status.toLowerCase() as Quest['status'],
    rank: q.rank as Quest['rank'],
    reward: q.reward ?? '',
    notes: q.notes ?? '',
    points: q.points,
    createdAt: q.createdAt ?? new Date().toISOString(),
    updatedAt: q.updatedAt ?? new Date().toISOString(),
  })),
  loot: (data.loot ?? []).map(l => ({
    id: l.id,
    name: l.name,
    description: l.description ?? '',
    quantity: l.quantity,
    holder: l.holderCharacterId ?? undefined,
    createdAt: l.createdAt ?? new Date().toISOString(),
  })),
});

// Define the shape of the context
interface PartyContextType {
  party: Party | null;
  isLoadingParty: boolean;
  error: string | null;
  createNewParty: (name: string, description: string) => Promise<void>;
  joinExistingParty: (partyId: string) => Promise<void>;
  leaveCurrentParty: () => Promise<void>;
  deleteParty: () => Promise<void>;
  addPartyQuest: (title: string, description: string, rank: 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S', reward: string, points?: number) => Promise<void>;
  updatePartyQuest: (questId: string, updates: Partial<Quest>) => Promise<void>;
  deletePartyQuest: (questId: string) => Promise<void>;
  addPartyLoot: (name: string, description: string, quantity: number) => Promise<void>;
  deletePartyLoot: (lootId: string) => Promise<void>;
  updatePartyNotes: (notes: string) => Promise<void>;
  refreshParty: (forcePartyId?: string) => Promise<Party | undefined>;
  partySaveInProgress: boolean;
  setIsPartyPageActive: (isActive: boolean) => void;
  updateParty: (updates: { name?: string; description?: string; rank?: 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S' }) => Promise<void>;
  updatePartyCredits: (credits: number) => Promise<void>;
  rankUpParty: () => Promise<void>;
  updateRankProgress: (value: number) => Promise<void>;
  importPartyFromCode: (exportCode: string) => Promise<void>;
  updateMemberRole: (characterId: string, role: 'standard' | 'admin' | 'gm') => Promise<void>;
  kickMember: (characterId: string) => Promise<void>;
  regenerateInviteCode: () => Promise<void>;
  transferOwnership: (characterId: string) => Promise<void>;
}

// Create the context with a default value
const PartyContext = createContext<PartyContextType | undefined>(undefined);

// Party provider component
export const PartyProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [party, setParty] = useState<Party | null>(null);
  const [isLoadingParty, setIsLoadingParty] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [partySaveInProgress, setPartySaveInProgress] = useState<boolean>(false);
  const [pollInterval, setPollInterval] = useState<NodeJS.Timeout | null>(null);
  const [isPartyPageActive, setIsPartyPageActive] = useState<boolean>(false);
  const prevCharacterIdRef = useRef<string | undefined>(undefined);
  
  const { character, setCharacter, saveCharacter } = useContext(ActiveCharacterContext);
  const { user: nativeUser } = useContext(NativeAuthContext);
  const anyAuthed = !!nativeUser;

  /** Fetch full party from API and map to frontend shape */
  const getApiParty = async (id: string): Promise<Party> => {
    const data = await apiRequest<ApiPartyResponse>(`/parties/${id}`);
    return mapApiParty(data!);
  };
  
  // Effect to load party when character changes or on initial load
  useEffect(() => {
    if (!anyAuthed || !character) {
      if (party !== null) {
        logger.debug('Clearing party state - no character or not signed in');
        setParty(null);
        setError(null);
      }
      return;
    }
    
    const currentCharacterId = character.id;
    const characterChanged = prevCharacterIdRef.current !== currentCharacterId;
    
    if (characterChanged) {
      logger.debug(`Character changed from ${prevCharacterIdRef.current} to ${currentCharacterId}`);
    }
    
    prevCharacterIdRef.current = currentCharacterId;
    
    if (character.parties && character.parties.activePartyId) {
      const activePartyId = character.parties.activePartyId;
      loadParty(activePartyId);
    } else {
      if (characterChanged && party !== null) {
        logger.debug('Character changed and new character has no party - clearing party state');
        setParty(null);
        setError(null);
      } else if (party !== null) {
        logger.debug('Character has no active party but party state exists - clearing');
        setParty(null);
      } else {
        logger.debug('Character has no active party - ready for party creation/joining');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [character?.id, character?.parties?.activePartyId, nativeUser]);
  
  // Set up polling to check for party updates
  useEffect(() => {
    if (pollInterval) {
      clearInterval(pollInterval);
      setPollInterval(null);
    }
    
    if (!party || !anyAuthed || !isPartyPageActive) {
      return;
    }
    
    logger.debug('Starting party polling as party page is active');
    
    let errorCount = 0;
    
    const interval = setInterval(async () => {
      try {
        await refreshParty();
        errorCount = 0;
      } catch (err) {
        errorCount++;
        logger.warn(`Party refresh error (${errorCount}/${PARTY_MAX_POLL_ERRORS}):`, err);
        if (errorCount >= PARTY_MAX_POLL_ERRORS) {
          logger.error(`Stopping party polling after ${PARTY_MAX_POLL_ERRORS} consecutive errors`);
          clearInterval(interval);
          setPollInterval(null);
        }
      }
    }, PARTY_POLL_INTERVAL_MS);
    
    setPollInterval(interval);
    
    return () => {
      clearInterval(interval);
      setPollInterval(null);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [party?.id, nativeUser, isPartyPageActive]);
  
  // Load party data by ID
  const loadParty = async (partyId: string) => {
    try {
      logger.debug('Loading party with ID:', partyId);
      setIsLoadingParty(true);
      setError(null);

      const partyData = await getApiParty(partyId);
      setParty(partyData);
    } catch (err) {
      logger.error('Error loading party:', err);
      setError('Failed to load party data. Check your connection and try again.');
    } finally {
      setIsLoadingParty(false);
    }
  };
  
  // Create a new party
  const createNewParty = async (name: string, _description: string) => {
    try {
      if (!character || !anyAuthed) {
        throw new Error('You must be signed in with an active character to create a party.');
      }

      setIsLoadingParty(true);
      setError(null);

      const created = await apiRequest<ApiPartyResponse>('/parties', { method: 'POST', body: { name, characterId: character.id } });
      const newParty = mapApiParty(created!);
      setParty(newParty);
      const updatedCharacter = addPartyToCharacter(character, newParty);
      setCharacter(updatedCharacter);
      try { await saveCharacter(updatedCharacter); } catch (saveErr) {
        logger.error('Error saving character after creating party:', saveErr);
        setError('Created party but failed to save character. Your party membership might not persist after logout.');
      }
    } catch (err) {
      logger.error('Error creating party:', err);
      setError(err instanceof Error ? err.message : 'Failed to create party. Please try again.');
    } finally {
      setIsLoadingParty(false);
    }
  };
  
  // Join an existing party
  const joinExistingParty = async (partyId: string) => {
    try {
      if (!character || !anyAuthed) {
        throw new Error('You must be signed in with an active character to join a party.');
      }

      setIsLoadingParty(true);
      setError(null);

      const data = await apiRequest<ApiPartyResponse>('/parties/join-by-code', {
        method: 'POST',
        body: { inviteCode: partyId, characterId: character.id },
      });
      const joinedParty = mapApiParty(data!);
      setParty(joinedParty);
      const updatedCharacter = addPartyToCharacter(character, joinedParty);
      setCharacter(updatedCharacter);
      try { await saveCharacter(updatedCharacter); } catch (saveErr) {
        logger.error('Error saving character after joining party:', saveErr);
        setError('Joined party but failed to save character. Your party membership might not persist after logout.');
      }
    } catch (err) {
      logger.error('Error joining party:', err);
      setError(err instanceof Error ? err.message : 'Failed to join party. Check the party ID and try again.');
    } finally {
      setIsLoadingParty(false);
    }
  };
  
  // Leave the current party
  const leaveCurrentParty = async () => {
    try {
      if (!character || !party || !anyAuthed) {
        throw new Error('You must be signed in with an active character in a party to leave.');
      }
      
      if (!party.id || party.id === 'undefined') {
        logger.error('Invalid party ID detected:', party.id);
        const updatedCharacter = removePartyFromCharacter(character, party.id);
        setCharacter(updatedCharacter);
        setParty(null);
        try {
          await saveCharacter(updatedCharacter);
        } catch (saveErr) {
          logger.error('Error saving character after removing invalid party:', saveErr);
        }
        return;
      }
      
      setIsLoadingParty(true);
      setError(null);
      
      try {
        await apiRequest(`/parties/${party.id}/leave`, { method: 'POST', body: { characterId: character.id } });
      } catch (leaveError) {
        logger.error('Error from leave party API:', leaveError);
      }
      
      const updatedCharacter = removePartyFromCharacter(character, party.id);
      setCharacter(updatedCharacter);
      setParty(null);
      
      try {
        await saveCharacter(updatedCharacter);
      } catch (saveErr) {
        logger.error('Error saving character after leaving party:', saveErr);
        setError('Left party but failed to save character. Your party status might not update correctly after logout.');
      }
    } catch (err) {
      logger.error('Error leaving party:', err);
      setError('Failed to leave party. Please try again.');
    } finally {
      setIsLoadingParty(false);
    }
  };
  
  // Delete the current party (only allowed for the creator)
  const deleteParty = async () => {
    try {
      if (!character || !party || !anyAuthed) {
        throw new Error('You must be signed in with an active character in a party to delete it.');
      }

      if (party.createdBy !== nativeUser!.id) {
        throw new Error('Only the party creator can delete the party.');
      }

      setIsLoadingParty(true);
      setError(null);
      await apiRequest(`/parties/${party.id}`, { method: 'DELETE' });
      const updatedCharacter = removePartyFromCharacter(character, party.id);
      setCharacter(updatedCharacter);
      setParty(null);
      try { await saveCharacter(updatedCharacter); } catch (saveErr) {
        logger.error('Error saving character after deleting party:', saveErr);
      }
    } catch (err) {
      logger.error('Error deleting party:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete party. Please try again.');
    } finally {
      setIsLoadingParty(false);
    }
  };
  
  // Refresh party data
  const refreshParty = async (forcePartyId?: string) => {
    if (partySaveInProgress) {
      logger.debug('RefreshParty skipped - save in progress');
      return;
    }

    const activePartyId = character?.parties?.activePartyId;
    const partyIdToRefresh = forcePartyId || party?.id || activePartyId;
    if (!partyIdToRefresh) {
      logger.debug('RefreshParty skipped - no party ID available');
      return;
    }
    
    try {
      logger.debug('Refreshing party data for party:', partyIdToRefresh);
      const refreshedParty = await Promise.race([
        getApiParty(partyIdToRefresh),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Party refresh timed out')), PARTY_REFRESH_TIMEOUT_MS)
        )
      ]) as Party;
      
      if (!party || JSON.stringify(refreshedParty) !== JSON.stringify(party)) {
        setParty(refreshedParty);
      }
      
      return refreshedParty;
    } catch (err) {
      logger.error('Error refreshing party data:', err);
      throw err;
    }
  };
  
  // Add a quest to the party
  const addPartyQuest = async (title: string, description: string, rank: 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S', reward: string, points: number = 1) => {
    if (!party) return;
    
    try {
      setPartySaveInProgress(true);
      setError(null);
      await apiRequest(`/parties/${party.id}/quests`, {
        method: 'POST',
        body: { title, description, rank, reward, points, status: 'ACTIVE' },
      });
      setParty(await getApiParty(party.id));
    } catch (err) {
      logger.error('Error adding quest:', err);
      setError('Failed to add quest. Please try again.');
    } finally {
      setPartySaveInProgress(false);
    }
  };
  
  // Update a quest
  const updatePartyQuest = async (questId: string, updates: Partial<Quest>) => {
    if (!party) return;
    
    try {
      setPartySaveInProgress(true);
      setError(null);
      const apiUpdates = updates.status
        ? { ...updates, status: updates.status.toUpperCase() as Quest['status'] }
        : updates;
      await apiRequest(`/parties/${party.id}/quests/${questId}`, { method: 'PUT', body: apiUpdates });
      setParty(await getApiParty(party.id));
    } catch (err) {
      logger.error('Error updating quest:', err);
      setError('Failed to update quest. Please try again.');
    } finally {
      setPartySaveInProgress(false);
    }
  };

  // Delete a quest
  const deletePartyQuest = async (questId: string) => {
    if (!party) return;

    try {
      setPartySaveInProgress(true);
      setError(null);
      await apiRequest(`/parties/${party.id}/quests/${questId}`, { method: 'DELETE' });
      setParty(await getApiParty(party.id));
    } catch (err) {
      logger.error('Error deleting quest:', err);
      setError('Failed to delete quest. Please try again.');
    } finally {
      setPartySaveInProgress(false);
    }
  };
  
  // Add loot to the party
  const addPartyLoot = async (name: string, description: string, quantity: number) => {
    if (!party) return;
    
    try {
      setPartySaveInProgress(true);
      setError(null);
      await apiRequest(`/parties/${party.id}/loot`, { method: 'POST', body: { name, description, quantity } });
      setParty(await getApiParty(party.id));
    } catch (err) {
      logger.error('Error adding loot:', err);
      setError('Failed to add loot. Please try again.');
    } finally {
      setPartySaveInProgress(false);
    }
  };
  
  // Delete a loot item from the party
  const deletePartyLoot = async (lootId: string) => {
    if (!party) return;
    try {
      setPartySaveInProgress(true);
      setError(null);
      await apiRequest(`/parties/${party.id}/loot/${lootId}`, { method: 'DELETE' });
      setParty(await getApiParty(party.id));
    } catch (err) {
      logger.error('Error deleting loot:', err);
      setError('Failed to delete loot. Please try again.');
    } finally {
      setPartySaveInProgress(false);
    }
  };
  
  // Update party notes
  const updatePartyNotes = async (notes: string) => {
    if (!party) return;
    
    try {
      setPartySaveInProgress(true);
      setError(null);
      await apiRequest(`/parties/${party.id}`, { method: 'PUT', body: { notes } });
      setParty(await getApiParty(party.id));
    } catch (err) {
      logger.error('Error updating party notes:', err);
      setError('Failed to update party notes. Please try again.');
    } finally {
      setPartySaveInProgress(false);
    }
  };
  
  // Update party
  const updateParty = async (updates: { name?: string; description?: string; rank?: 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S' }) => {
    if (!party) return;
    
    try {
      setPartySaveInProgress(true);
      setError(null);
      await apiRequest(`/parties/${party.id}`, { method: 'PUT', body: updates });
      setParty(await getApiParty(party.id));
    } catch (err) {
      logger.error('Error updating party:', err);
      setError('Failed to update party. Please try again.');
    } finally {
      setPartySaveInProgress(false);
    }
  };
  
  // Update party credits
  const updatePartyCredits = async (credits: number) => {
    if (!party) return;
    
    try {
      setPartySaveInProgress(true);
      setError(null);
      await apiRequest(`/parties/${party.id}/credits`, { method: 'PATCH', body: { credits } });
      setParty(await getApiParty(party.id));
    } catch (err) {
      logger.error('Error updating party credits:', err);
      setError('Failed to update party credits. Please try again.');
    } finally {
      setPartySaveInProgress(false);
    }
  };

  // Rank up the party to the next tier
  const rankUpParty = async () => {
    if (!party) return;

    try {
      setPartySaveInProgress(true);
      setError(null);

      const upgraded = rankUpPartyPure(party);
      if (upgraded.rank === party.rank) return;

      await apiRequest(`/parties/${party.id}`, {
        method: 'PUT',
        body: { rank: upgraded.rank, questsCompleted: upgraded.questsCompleted, rankProgress: upgraded.rankProgress },
      });
      setParty(await getApiParty(party.id));
    } catch (err) {
      logger.error('Error ranking up party:', err);
      setError('Failed to rank up party. Please try again.');
    } finally {
      setPartySaveInProgress(false);
    }
  };

  // Update rank progress (0–10)
  const updateRankProgress = async (value: number) => {
    if (!party) return;

    try {
      setPartySaveInProgress(true);
      setError(null);

      const clamped = Math.max(0, Math.min(10, value));
      await apiRequest(`/parties/${party.id}`, { method: 'PUT', body: { rankProgress: clamped } });
      setParty(await getApiParty(party.id));
    } catch (err) {
      logger.error('Error updating rank progress:', err);
      setError('Failed to update rank progress. Please try again.');
    } finally {
      setPartySaveInProgress(false);
    }
  };

  // Update a party member's role (creator only)
  const updateMemberRole = async (characterId: string, role: 'standard' | 'admin' | 'gm'): Promise<void> => {
    if (!party) return;
    await apiRequest(`/parties/${party.id}/members/${characterId}/role`, {
      method: 'PATCH',
      body: { role },
    });
    setParty(prev => prev ? {
      ...prev,
      members: prev.members.map(m => m.id === characterId ? { ...m, role } : m),
    } : null);
  };

  // Kick a member from the party (admin+ only)
  const kickMember = async (characterId: string): Promise<void> => {
    if (!party) return;
    const result = await apiRequest<{ characterId: string; newInviteCode: string }>(
      `/parties/${party.id}/members/${characterId}`,
      { method: 'DELETE' },
    );
    setParty(prev => prev ? {
      ...prev,
      members: prev.members.filter(m => m.id !== characterId),
      inviteCode: result?.newInviteCode ?? prev.inviteCode,
    } : null);
  };

  // Transfer party ownership to another member (creator only)
  const transferOwnership = async (characterId: string): Promise<void> => {
    if (!party) return;
    const result = await apiRequest<{ newOwnerId: string; characterId: string }>(
      `/parties/${party.id}/transfer-ownership`,
      { method: 'POST', body: { characterId } },
    );
    if (result) {
      setParty(prev => prev ? {
        ...prev,
        createdBy: result.newOwnerId,
        members: prev.members.map(m =>
          m.id === characterId ? { ...m, role: 'admin' } : m
        ),
      } : null);
    }
  };

  // Regenerate the party invite code (admin+ only)
  const regenerateInviteCode = async (): Promise<void> => {
    if (!party) return;
    const result = await apiRequest<{ inviteCode: string }>(
      `/parties/${party.id}/regenerate-invite`,
      { method: 'POST' },
    );
    if (result?.inviteCode) {
      setParty(prev => prev ? { ...prev, inviteCode: result.inviteCode } : null);
    }
  };

  // Import a party from an export code
  const importPartyFromCode = async (exportCode: string): Promise<void> => {
    if (!character) {
      throw new Error('Import requires an active character.');
    }
    let payload: {
      name: string;
      description?: string;
      notes?: string;
      credits?: number;
      quests?: Array<{ title: string; description?: string; rank?: string; reward?: string; points?: number }>;
      loot?: Array<{ name: string; description?: string; quantity?: number }>;
    };
    try {
      const raw = atob(exportCode);
      let json: string;
      try {
        json = decodeURIComponent(escape(raw));
      } catch {
        json = raw;
      }
      payload = JSON.parse(json);
    } catch {
      throw new Error('Invalid export code. Please check it and try again.');
    }

    setIsLoadingParty(true);
    setError(null);
    try {
      const created = await apiRequest<ApiPartyResponse>('/parties', {
        method: 'POST',
        body: { name: payload.name, characterId: character.id },
      });
      const newPartyId = created!.id;

      if (payload.notes || payload.credits !== undefined || payload.description) {
        await apiRequest(`/parties/${newPartyId}`, {
          method: 'PUT',
          body: {
            notes: payload.notes ?? null,
            credits: payload.credits ?? 0,
            description: payload.description ?? undefined,
          },
        });
      }

      for (const q of payload.quests ?? []) {
        await apiRequest(`/parties/${newPartyId}/quests`, {
          method: 'POST',
          body: {
            title: q.title,
            description: q.description ?? '',
            rank: q.rank ?? 'F',
            reward: q.reward ?? '',
            points: q.points ?? 0,
            status: 'ACTIVE',
          },
        });
      }

      for (const l of payload.loot ?? []) {
        await apiRequest(`/parties/${newPartyId}/loot`, {
          method: 'POST',
          body: { name: l.name, description: l.description ?? '', quantity: l.quantity ?? 1 },
        });
      }

      const finalParty = await getApiParty(newPartyId);
      setParty(finalParty);
      const updatedCharacter = addPartyToCharacter(character, finalParty);
      setCharacter(updatedCharacter);
      try { await saveCharacter(updatedCharacter); } catch (saveErr) {
        logger.error('Error saving character after importing party:', saveErr);
      }
    } catch (err) {
      logger.error('Error importing party:', err);
      setError(err instanceof Error ? err.message : 'Failed to import party.');
      throw err;
    } finally {
      setIsLoadingParty(false);
    }
  };

  return (
    <PartyContext.Provider
      value={{
        party,
        isLoadingParty,
        error,
        createNewParty,
        joinExistingParty,
        leaveCurrentParty,
        deleteParty,
        addPartyQuest,
        updatePartyQuest,
        deletePartyQuest,
        addPartyLoot,
        deletePartyLoot,
        updatePartyNotes,
        refreshParty,
        partySaveInProgress,
        setIsPartyPageActive,
        updateParty,
        updatePartyCredits,
        rankUpParty,
        updateRankProgress,
        importPartyFromCode,
        updateMemberRole,
        kickMember,
        regenerateInviteCode,
        transferOwnership,
      }}
    >
      {children}
    </PartyContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useParty = () => {
  const context = useContext(PartyContext);
  if (context === undefined) {
    throw new Error('useParty must be used within a PartyProvider');
  }
  return context;
};

export { PartyContext };
