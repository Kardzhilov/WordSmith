

import { InitiativeEntry, CombatSession, InitiativeSort } from '../../../types/Combat';


export function sortByInitiative(
  participants: InitiativeEntry[],
  sortOrder: InitiativeSort
): InitiativeEntry[] {
  return [...participants].sort((a, b) => {
    if (a.isDown && !b.isDown) return 1;
    if (!a.isDown && b.isDown) return -1;

    if (sortOrder === 'descending') {
      return b.initiative - a.initiative;
    } else {
      return a.initiative - b.initiative;
    }
  });
}


export function getActiveParticipants(participants: InitiativeEntry[]): InitiativeEntry[] {
  return participants.filter(p => !p.isDown);
}


export function getDownedParticipants(participants: InitiativeEntry[]): InitiativeEntry[] {
  return participants.filter(p => p.isDown);
}


export function getCarouselOrder(
  participants: InitiativeEntry[],
  currentParticipantId: string | null,
  sortOrder: InitiativeSort
): InitiativeEntry[] {
  const sorted = sortByInitiative(participants, sortOrder);
  const active = getActiveParticipants(sorted);

  if (active.length === 0 || !currentParticipantId) {
    return sorted; // No rotation if no active participants
  }

  const turnOrder: InitiativeEntry[] = [];
  const processedIds = new Set<string>();

  const currentParticipant = active.find(p => p.id === currentParticipantId);
  if (currentParticipant) {
    turnOrder.push(currentParticipant);
    processedIds.add(currentParticipant.id);
  }

  let lastAddedId = currentParticipantId;
  let attempts = 0;
  const maxAttempts = active.length * 2; // Safety limit

  while (turnOrder.length < active.length && attempts < maxAttempts) {
    attempts++;

    let nextParticipant: InitiativeEntry | null = null;

    const delayedWaitingAfter = active.find(
      p => !processedIds.has(p.id) &&
           p.delayedThisTurn &&
           p.delayTargetId === lastAddedId &&
           p.delayInsertBefore === false
    );

    if (delayedWaitingAfter) {
      nextParticipant = delayedWaitingAfter;
    } else {
      const lastIndex = active.findIndex(p => p.id === lastAddedId);
      if (lastIndex !== -1) {
        for (let i = 1; i <= active.length; i++) {
          const candidateIndex = (lastIndex + i) % active.length;
          const candidate = active[candidateIndex];

          if (processedIds.has(candidate.id)) continue;

          const delayedWaitingBefore = active.find(
            p => !processedIds.has(p.id) &&
                 p.delayedThisTurn &&
                 p.delayTargetId === candidate.id &&
                 p.delayInsertBefore === true
          );

          if (delayedWaitingBefore) {
            nextParticipant = delayedWaitingBefore;
            break;
          }

          if (!candidate.delayedThisTurn) {
            nextParticipant = candidate;
            break;
          }
        }
      }
    }

    if (nextParticipant) {
      turnOrder.push(nextParticipant);
      processedIds.add(nextParticipant.id);
      lastAddedId = nextParticipant.id;
    } else {
      const remaining = active.find(p => !processedIds.has(p.id));
      if (remaining) {
        turnOrder.push(remaining);
        processedIds.add(remaining.id);
        lastAddedId = remaining.id;
      } else {
        break;
      }
    }
  }

  return [...turnOrder, ...getDownedParticipants(sorted)];
}


export function getCurrentParticipant(
  participants: InitiativeEntry[],
  currentParticipantId: string | null
): InitiativeEntry | null {
  if (!currentParticipantId) return null;
  return participants.find(p => p.id === currentParticipantId) || null;
}


export function getNextParticipant(
  participants: InitiativeEntry[],
  currentParticipantId: string | null,
  sortOrder: InitiativeSort
): InitiativeEntry | null {
  const sorted = sortByInitiative(participants, sortOrder);
  const active = getActiveParticipants(sorted);

  if (active.length === 0) return null;

  if (!currentParticipantId) {
    return active[0]; // Start with first active participant
  }

  const delayedWaitingAfterCurrent = active.find(
    p => p.delayedThisTurn &&
         p.delayTargetId === currentParticipantId &&
         p.delayInsertBefore === false
  );

  if (delayedWaitingAfterCurrent) {
    return delayedWaitingAfterCurrent;
  }

  const currentIndex = active.findIndex(p => p.id === currentParticipantId);

  if (currentIndex === -1) {
    return active[0]; // Current not found, start over
  }

  let nextIndex = (currentIndex + 1) % active.length;
  let attempts = 0;
  const maxAttempts = active.length;

  while (attempts < maxAttempts) {
    const nextParticipant = active[nextIndex];

    const delayedWaitingBeforeNext = active.find(
      p => p.delayedThisTurn &&
           p.delayTargetId === nextParticipant.id &&
           p.delayInsertBefore === true
    );

    if (delayedWaitingBeforeNext) {
      return delayedWaitingBeforeNext;
    }

    if (!nextParticipant.delayedThisTurn) {
      return nextParticipant;
    }

    nextIndex = (nextIndex + 1) % active.length;
    attempts++;
  }

  return active[0];
}


export function wouldCompleteRound(
  participants: InitiativeEntry[],
  currentParticipantId: string | null,
  sortOrder: InitiativeSort
): boolean {
  const sorted = sortByInitiative(participants, sortOrder);
  const active = getActiveParticipants(sorted);

  if (active.length === 0) return false;

  if (!currentParticipantId) return false;

  const currentIndex = active.findIndex(p => p.id === currentParticipantId);

  if (currentIndex === -1) return false;

  return currentIndex === active.length - 1;
}


export function insertParticipantByInitiative(
  participants: InitiativeEntry[],
  newParticipant: InitiativeEntry,
  sortOrder: InitiativeSort
): InitiativeEntry[] {
  const updated = [...participants, newParticipant];
  return sortByInitiative(updated, sortOrder);
}


export function handleParticipantDown(
  session: CombatSession,
  participantId: string,
  sortOrder: InitiativeSort
): { updatedSession: CombatSession; turnAdvanced: boolean } {
  const updatedParticipants = session.participants.map(p =>
    p.id === participantId ? { ...p, isDown: true } : p
  );

  const wasCurrentParticipant = session.currentParticipantId === participantId;
  let newCurrentId = session.currentParticipantId;
  let turnAdvanced = false;

  if (wasCurrentParticipant) {
    const next = getNextParticipant(updatedParticipants, participantId, sortOrder);
    newCurrentId = next?.id || null;
    turnAdvanced = true;
  }

  return {
    updatedSession: {
      ...session,
      participants: updatedParticipants,
      currentParticipantId: newCurrentId,
      updatedAt: new Date().toISOString()
    },
    turnAdvanced
  };
}


export function handleParticipantUp(
  session: CombatSession,
  participantId: string,
  sortOrder: InitiativeSort
): CombatSession {
  const updatedParticipants = session.participants.map(p =>
    p.id === participantId ? { ...p, isDown: false } : p
  );

  return {
    ...session,
    participants: sortByInitiative(updatedParticipants, sortOrder),
    updatedAt: new Date().toISOString()
  };
}


export function getUniqueParticipantName(
  existingParticipants: InitiativeEntry[],
  baseName: string
): string {
  const existingNames = existingParticipants.map(p => p.name);

  if (!existingNames.includes(baseName)) {
    return baseName;
  }

  let highestNum = 0;
  const pattern = new RegExp(`^${baseName}\\s*#(\\d+)$`);

  for (const name of existingNames) {
    if (name === baseName) {
      highestNum = Math.max(highestNum, 1);
    } else {
      const match = name.match(pattern);
      if (match) {
        const num = parseInt(match[1], 10);
        highestNum = Math.max(highestNum, num);
      }
    }
  }

  return `${baseName} #${highestNum + 1}`;
}


export function handleDelayTurn(
  session: CombatSession,
  participantId: string,
  targetParticipantId: string,
  insertBefore: boolean,
  sortOrder: InitiativeSort
): CombatSession {
  const participant = session.participants.find(p => p.id === participantId);

  if (!participant || participant.isDown || participantId !== session.currentParticipantId) {
    return session;
  }

  const updatedParticipants = session.participants.map(p =>
    p.id === participantId
      ? {
          ...p,
          delayedThisTurn: true,
          delayTargetId: targetParticipantId,
          delayInsertBefore: insertBefore
        }
      : p
  );

  const nextParticipant = getNextParticipant(
    updatedParticipants,
    participantId,
    sortOrder
  );

  return {
    ...session,
    participants: updatedParticipants,
    currentParticipantId: nextParticipant?.id || null,
    updatedAt: new Date().toISOString()
  };
}


export function resetDelayedParticipants(
  participants: InitiativeEntry[]
): InitiativeEntry[] {
  return participants.map(p => {
    if (p.delayedThisTurn) {
      return {
        ...p,
        delayedThisTurn: false,
        delayTargetId: undefined,
        delayInsertBefore: undefined
      };
    }
    return p;
  });
}
