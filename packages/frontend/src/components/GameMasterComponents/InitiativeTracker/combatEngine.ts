/**
 * Combat Engine - Pure logic for initiative tracking and turn management
 * 
 * This module handles the core combat logic separate from UI concerns.
 * It maintains two conceptual "views" of participants:
 * 1. Initiative List: Canonical ordering by initiative value (high→low or low→high)
 * 2. Carousel List: Display ordering with current participant at position 0
 * 
 * Key Design Principles:
 * - Turn tracking by participant ID, not array index (robust against add/remove)
 * - Participants can be added/removed/downed without breaking turn order
 * - Initiative changes mid-combat are handled gracefully
 * - Round tracking based on current participant position, not "acted" arrays
 */

import { InitiativeEntry, CombatSession, InitiativeSort } from '../../../types/Combat';

/**
 * Sorts participants by initiative value
 * Active participants are always listed before downed participants
 */
export function sortByInitiative(
  participants: InitiativeEntry[],
  sortOrder: InitiativeSort
): InitiativeEntry[] {
  return [...participants].sort((a, b) => {
    // Downed participants always go to the end
    if (a.isDown && !b.isDown) return 1;
    if (!a.isDown && b.isDown) return -1;
    
    // Both same state: sort by initiative value
    if (sortOrder === 'descending') {
      return b.initiative - a.initiative;
    } else {
      return a.initiative - b.initiative;
    }
  });
}

/**
 * Gets only active (not downed) participants from the initiative list
 */
export function getActiveParticipants(participants: InitiativeEntry[]): InitiativeEntry[] {
  return participants.filter(p => !p.isDown);
}

/**
 * Gets only downed participants from the initiative list
 */
export function getDownedParticipants(participants: InitiativeEntry[]): InitiativeEntry[] {
  return participants.filter(p => p.isDown);
}

/**
 * Generates the carousel display order with current participant at index 0
 * This creates the "queue" view: [current, next, next+1, ..., last]
 * Properly positions delayed participants in their delayed position
 */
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
  
  // Build the turn order respecting delays
  const turnOrder: InitiativeEntry[] = [];
  const processedIds = new Set<string>();
  
  // Start with current participant
  const currentParticipant = active.find(p => p.id === currentParticipantId);
  if (currentParticipant) {
    turnOrder.push(currentParticipant);
    processedIds.add(currentParticipant.id);
  }
  
  // Process remaining participants in initiative order
  let lastAddedId = currentParticipantId;
  let attempts = 0;
  const maxAttempts = active.length * 2; // Safety limit
  
  while (turnOrder.length < active.length && attempts < maxAttempts) {
    attempts++;
    
    // Find next participant using same logic as getNextParticipant
    let nextParticipant: InitiativeEntry | null = null;
    
    // Check if any delayed participant should act after the last added participant
    const delayedWaitingAfter = active.find(
      p => !processedIds.has(p.id) &&
           p.delayedThisTurn && 
           p.delayTargetId === lastAddedId && 
           p.delayInsertBefore === false
    );
    
    if (delayedWaitingAfter) {
      nextParticipant = delayedWaitingAfter;
    } else {
      // Find next non-delayed participant in initiative order
      const lastIndex = active.findIndex(p => p.id === lastAddedId);
      if (lastIndex !== -1) {
        for (let i = 1; i <= active.length; i++) {
          const candidateIndex = (lastIndex + i) % active.length;
          const candidate = active[candidateIndex];
          
          if (processedIds.has(candidate.id)) continue;
          
          // Check if any delayed participant should act before this candidate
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
          
          // If candidate is not delayed, use them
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
      // Fallback: add first unprocessed participant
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
  
  // Add downed participants at the end
  return [...turnOrder, ...getDownedParticipants(sorted)];
}

/**
 * Gets the current turn participant by ID
 */
export function getCurrentParticipant(
  participants: InitiativeEntry[],
  currentParticipantId: string | null
): InitiativeEntry | null {
  if (!currentParticipantId) return null;
  return participants.find(p => p.id === currentParticipantId) || null;
}

/**
 * Gets the next participant in turn order
 * Returns null if no active participants
 * Handles delayed participants - checks if any should act before/after current
 */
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
  
  // Check if any delayed participants should act after current participant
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
  
  // Get next in order, wrapping around, skipping delayed participants
  let nextIndex = (currentIndex + 1) % active.length;
  let attempts = 0;
  const maxAttempts = active.length;
  
  while (attempts < maxAttempts) {
    const nextParticipant = active[nextIndex];
    
    // Check if any delayed participant should act before this next participant
    const delayedWaitingBeforeNext = active.find(
      p => p.delayedThisTurn && 
           p.delayTargetId === nextParticipant.id && 
           p.delayInsertBefore === true
    );
    
    if (delayedWaitingBeforeNext) {
      return delayedWaitingBeforeNext;
    }
    
    // If not delayed themselves, return this participant
    if (!nextParticipant.delayedThisTurn) {
      return nextParticipant;
    }
    
    // This participant is delayed, skip them
    nextIndex = (nextIndex + 1) % active.length;
    attempts++;
  }
  
  // All participants are delayed somehow, return first one
  return active[0];
}

/**
 * Checks if advancing to the next participant would complete a round
 * Round completes when we circle back to the first participant in initiative order
 */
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
  
  // If current is the last in initiative order, next turn starts new round
  return currentIndex === active.length - 1;
}

/**
 * Inserts a participant into the initiative list based on their initiative value
 * Maintains sort order (active before downed, then by initiative)
 */
export function insertParticipantByInitiative(
  participants: InitiativeEntry[],
  newParticipant: InitiativeEntry,
  sortOrder: InitiativeSort
): InitiativeEntry[] {
  const updated = [...participants, newParticipant];
  return sortByInitiative(updated, sortOrder);
}

/**
 * Handles a participant being marked as down
 * If they're the current participant, advances turn automatically
 */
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
    // Current participant went down - advance turn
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

/**
 * Handles a participant being marked as up (restored)
 * Slots them back into initiative order based on their initiative value
 */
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

/**
 * Checks for duplicate names and auto-numbers if needed
 * Returns name with #N appended if duplicates exist
 */
export function getUniqueParticipantName(
  existingParticipants: InitiativeEntry[],
  baseName: string
): string {
  const existingNames = existingParticipants.map(p => p.name);
  
  // Check if base name exists
  if (!existingNames.includes(baseName)) {
    return baseName;
  }
  
  // Find highest number for this name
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

/**
 * Handles delaying a participant's turn
 * Marks the current participant as delayed and stores where they want to act
 * Their turn will be skipped and they'll act at the target position instead
 * 
 * @param session - Current combat session
 * @param participantId - ID of participant delaying their turn (should be current participant)
 * @param targetParticipantId - ID of participant to act relative to
 * @param insertBefore - If true, act before target; if false, act after target
 * @returns Updated session with participant marked as delayed and turn advanced to next
 */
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
  
  // Mark participant as delayed with target info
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
  
  // Advance to next non-delayed participant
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

/**
 * Resets all delayed participants' delay flags
 * Called at the start of a new round to clear delay state
 * 
 * @param participants - Array of participants to reset
 * @returns Updated participants with delays cleared
 */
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
