/**
 * useCombatTurns Hook
 * 
 * Manages turn advancement logic and monster rest system
 * Separated from session management for cleaner concerns
 */

import { useCallback } from 'react';
import { CombatSession, InitiativeSort } from '../../../types/Combat';
import * as combatEngine from './combatEngine';
import * as monsterUtils from '../../../utils/monsterUtils';

interface UseCombatTurnsParams {
  session: CombatSession | null;
  sortOrder: InitiativeSort;
  updateSession: (updater: (prev: CombatSession) => CombatSession) => void;
  onTurnAdvance?: () => void;
}

export function useCombatTurns({
  session,
  sortOrder,
  updateSession,
  onTurnAdvance
}: UseCombatTurnsParams) {
  /**
   * Advances to the next turn, incrementing rest for monsters
   */
  const nextTurn = useCallback(() => {
    if (!session || !session.currentParticipantId) return;
    
    const currentParticipant = combatEngine.getCurrentParticipant(
      session.participants,
      session.currentParticipantId
    );
    
    if (!currentParticipant) return;
    
    updateSession((prev) => {
      // Decrement status effects for current participant
      const participantsWithUpdatedEffects = prev.participants.map((p) => {
        if (p.id === currentParticipant.id) {
          return {
            ...p,
            statusEffects: (p.statusEffects || [])
              .map((effect) => ({
                ...effect,
                duration: effect.duration > 0 ? effect.duration - 1 : effect.duration
              }))
              .filter((effect) => effect.duration !== 0)
          };
        }
        return p;
      });
      
      // Increment rest for monster
      const participantsWithRest = participantsWithUpdatedEffects.map((p) => {
        if (
          p.id === currentParticipant.id &&
          p.type === 'monster' &&
          p.monsterData
        ) {
          const currentRest =
            p.monsterData.currentRestCheck ||
            p.monsterData.baseRestCheck ||
            10;
          const newRest = monsterUtils.incrementMonsterRest(
            currentRest,
            p.monsterData.rank
          );
          
          return {
            ...p,
            monsterData: {
              ...p.monsterData,
              currentRestCheck: newRest
            }
          };
        }
        return p;
      });
      
      // Clear delay flag if current participant was delayed and just acted
      const participantsAfterDelayCheck = participantsWithRest.map(p => {
        if (p.id === currentParticipant.id && p.delayedThisTurn) {
          return {
            ...p,
            delayedThisTurn: false,
            delayTargetId: undefined,
            delayInsertBefore: undefined
          };
        }
        return p;
      });
      
      // Get next participant
      const nextParticipant = combatEngine.getNextParticipant(
        participantsAfterDelayCheck,
        prev.currentParticipantId,
        sortOrder
      );
      
      // Check if round completed
      const completedRound = combatEngine.wouldCompleteRound(
        participantsAfterDelayCheck,
        prev.currentParticipantId,
        sortOrder
      );
      
      const newRound = completedRound ? prev.round + 1 : prev.round;
      
      // Reset delayed participants at start of new round
      const finalParticipants = completedRound
        ? combatEngine.resetDelayedParticipants(participantsAfterDelayCheck)
        : participantsAfterDelayCheck;
      
      return {
        ...prev,
        participants: finalParticipants,
        currentParticipantId: nextParticipant?.id || null,
        round: newRound,
        updatedAt: new Date().toISOString()
      };
    });
    
    onTurnAdvance?.();
  }, [session, sortOrder, updateSession, onTurnAdvance]);
  
  /**
   * Advances turn without incrementing rest (used after Rest button)
   */
  const nextTurnWithoutRestIncrement = useCallback(() => {
    if (!session || !session.currentParticipantId) return;
    
    const currentParticipant = combatEngine.getCurrentParticipant(
      session.participants,
      session.currentParticipantId
    );
    
    if (!currentParticipant) return;
    
    updateSession((prev) => {
      // Decrement status effects for current participant
      const participantsWithUpdatedEffects = prev.participants.map((p) => {
        if (p.id === currentParticipant.id) {
          return {
            ...p,
            statusEffects: (p.statusEffects || [])
              .map((effect) => ({
                ...effect,
                duration: effect.duration > 0 ? effect.duration - 1 : effect.duration
              }))
              .filter((effect) => effect.duration !== 0)
          };
        }
        return p;
      });
      
      // Clear delay flag if current participant was delayed and just acted
      const participantsAfterDelayCheck = participantsWithUpdatedEffects.map(p => {
        if (p.id === currentParticipant.id && p.delayedThisTurn) {
          return {
            ...p,
            delayedThisTurn: false,
            delayTargetId: undefined,
            delayInsertBefore: undefined
          };
        }
        return p;
      });
      
      // Get next participant (no rest increment)
      const nextParticipant = combatEngine.getNextParticipant(
        participantsAfterDelayCheck,
        prev.currentParticipantId,
        sortOrder
      );
      
      // Check if round completed
      const completedRound = combatEngine.wouldCompleteRound(
        participantsAfterDelayCheck,
        prev.currentParticipantId,
        sortOrder
      );
      
      const newRound = completedRound ? prev.round + 1 : prev.round;
      
      // Reset delayed participants at start of new round
      const finalParticipants = completedRound
        ? combatEngine.resetDelayedParticipants(participantsAfterDelayCheck)
        : participantsAfterDelayCheck;
      
      return {
        ...prev,
        participants: finalParticipants,
        currentParticipantId: nextParticipant?.id || null,
        round: newRound,
        updatedAt: new Date().toISOString()
      };
    });
    
    onTurnAdvance?.();
  }, [session, sortOrder, updateSession, onTurnAdvance]);
  
  return {
    nextTurn,
    nextTurnWithoutRestIncrement
  };
}
