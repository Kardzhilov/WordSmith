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
  
  // Find current participant index in active list
  const currentIndex = active.findIndex(p => p.id === currentParticipantId);
  
  if (currentIndex === -1) {
    // Current participant not found (maybe downed?) - use first active
    return sorted;
  }
  
  // Rotate active participants so current is at index 0
  const rotated: InitiativeEntry[] = [];
  for (let i = 0; i < active.length; i++) {
    const index = (currentIndex + i) % active.length;
    rotated.push(active[index]);
  }
  
  // Add downed participants at the end
  return [...rotated, ...getDownedParticipants(sorted)];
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
  
  const currentIndex = active.findIndex(p => p.id === currentParticipantId);
  
  if (currentIndex === -1) {
    return active[0]; // Current not found, start over
  }
  
  // Next participant (wraps around)
  const nextIndex = (currentIndex + 1) % active.length;
  return active[nextIndex];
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
