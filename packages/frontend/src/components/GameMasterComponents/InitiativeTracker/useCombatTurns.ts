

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

  const nextTurn = useCallback(() => {
    if (!session || !session.currentParticipantId) return;

    const currentParticipant = combatEngine.getCurrentParticipant(
      session.participants,
      session.currentParticipantId
    );

    if (!currentParticipant) return;

    updateSession((prev) => {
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

      const nextParticipant = combatEngine.getNextParticipant(
        participantsAfterDelayCheck,
        prev.currentParticipantId,
        sortOrder
      );

      const completedRound = combatEngine.wouldCompleteRound(
        participantsAfterDelayCheck,
        prev.currentParticipantId,
        sortOrder
      );

      const newRound = completedRound ? prev.round + 1 : prev.round;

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


  const nextTurnWithoutRestIncrement = useCallback(() => {
    if (!session || !session.currentParticipantId) return;

    const currentParticipant = combatEngine.getCurrentParticipant(
      session.participants,
      session.currentParticipantId
    );

    if (!currentParticipant) return;

    updateSession((prev) => {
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

      const nextParticipant = combatEngine.getNextParticipant(
        participantsAfterDelayCheck,
        prev.currentParticipantId,
        sortOrder
      );

      const completedRound = combatEngine.wouldCompleteRound(
        participantsAfterDelayCheck,
        prev.currentParticipantId,
        sortOrder
      );

      const newRound = completedRound ? prev.round + 1 : prev.round;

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
