import { v4 as uuidv4 } from 'uuid';
import { CombatSession, InitiativeEntry } from '../types/Combat';
import { apiRequest } from './apiClient';

export const saveCombatSession = async (session: CombatSession): Promise<void> => {
  await apiRequest('/combat', { method: 'POST', body: session });
};

export const loadCombatSession = async (): Promise<CombatSession | null> => {
  try {
    return await apiRequest<CombatSession | null>('/combat');
  } catch {
    return null;
  }
};

export const deleteCombatSession = async (): Promise<void> => {
  await apiRequest('/combat', { method: 'DELETE' });
};

// Backward-compatible API-named aliases used by existing hooks
export const saveCombatSessionApi = saveCombatSession;
export const loadCombatSessionApi = loadCombatSession;
export const deleteCombatSessionApi = deleteCombatSession;

export const createCombatSession = (): CombatSession => {
  const currentDate = new Date().toISOString();
  return {
    id: uuidv4(),
    round: 1,
    currentParticipantId: null,
    participants: [],
    isActive: true,
    createdAt: currentDate,
    updatedAt: currentDate,
  };
};

export const addParticipantToCombat = async (session: CombatSession, participant: InitiativeEntry): Promise<CombatSession> => {
  const updatedSession = {
    ...session,
    participants: [...session.participants, participant],
    updatedAt: new Date().toISOString(),
  };

  await saveCombatSession(updatedSession);
  return updatedSession;
};

export const updateParticipantInCombat = async (session: CombatSession, updatedParticipant: InitiativeEntry): Promise<CombatSession> => {
  const updatedSession = {
    ...session,
    participants: session.participants.map(p =>
      p.id === updatedParticipant.id ? updatedParticipant : p,
    ),
    updatedAt: new Date().toISOString(),
  };

  await saveCombatSession(updatedSession);
  return updatedSession;
};

export const removeParticipantFromCombat = async (session: CombatSession, participantId: string): Promise<CombatSession> => {
  const updatedSession = {
    ...session,
    participants: session.participants.filter(p => p.id !== participantId),
    updatedAt: new Date().toISOString(),
  };

  await saveCombatSession(updatedSession);
  return updatedSession;
};

export const endCombatSession = async (session: CombatSession): Promise<void> => {
  const endedSession = {
    ...session,
    isActive: false,
    updatedAt: new Date().toISOString(),
  };

  await saveCombatSession(endedSession);
  await deleteCombatSession();
};

export const clearCache = (): void => {
  // No-op: API-backed implementation does not cache folder IDs.
};
