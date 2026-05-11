/**
 * InitiativeTracker - Main Coordinator Component (Refactored)
 * 
 * This is the slim coordinator that:
 * - Uses hooks for state management
 * - Delegates logic to combatEngine
 * - Renders child components
 * - Handles callbacks and integration
 */

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  IconButton,
  Tooltip,
  CircularProgress,
  Alert,
  Snackbar
} from '@mui/material';
import {
  PlayArrow as PlayIcon,
  Stop as StopIcon,
  SkipNext as NextTurnIcon,
  CasinoOutlined as RollIcon,
  Add as AddIcon,
  KeyboardArrowUp as SortAscIcon,
  KeyboardArrowDown as SortDescIcon
} from '@mui/icons-material';
import { InitiativeEntry, InitiativeSort, InitiativeRollOptions } from '../../types/Combat';
import { CombinedMonster } from '../../services/monsterService';
import { PartyMember } from '../../types/Party';
import * as monsterUtils from '../../utils/monsterUtils';
import * as combatEngine from './InitiativeTracker/combatEngine';
import { useInitiativeSession } from './InitiativeTracker/useInitiativeSession';
import { useCombatTurns } from './InitiativeTracker/useCombatTurns';
import { InitiativeList } from './InitiativeTracker/InitiativeList';
import { RollInitiativeDialog } from './InitiativeTracker/RollInitiativeDialog';
import { DelayTurnDialog } from './InitiativeTracker/DelayTurnDialog';
import { InitiativeResultsDialog } from './InitiativeTracker/InitiativeResultsDialog';
import { fetchSharedStats } from '../../logic/utils/linkedCharactersUtils';
import logger from '../../utils/logger';
import { LINKED_STATS_REFRESH_INTERVAL_MS } from '../../config/constants';

interface InitiativeTrackerProps {
  onAddCharacters: () => void;
  onAddMonsters: () => void;
  monstersToAdd?: Array<{ monster: CombinedMonster; quantity: number }> | null;
  membersToAdd?: PartyMember[] | null;
  onMonstersAdded?: () => void;
  onMembersAdded?: () => void;
  onParticipantSelect?: (participant: InitiativeEntry) => void;
  onParticipantUpdate?: (participant: InitiativeEntry) => void;
  onCurrentTurnChange?: (participant: InitiativeEntry | null) => void;
  onTurnAdvance?: () => void;
  externalParticipantUpdate?: InitiativeEntry | null;
}

const InitiativeTracker: React.FC<InitiativeTrackerProps> = ({
  onAddCharacters,
  onAddMonsters,
  monstersToAdd,
  membersToAdd,
  onMonstersAdded,
  onMembersAdded,
  onParticipantSelect,
  onParticipantUpdate,
  onCurrentTurnChange,
  onTurnAdvance,
  externalParticipantUpdate
}) => {
  const {
    session,
    isLoading,
    saveError,
    updateSession,
    createSession,
    deleteSession,
    retrySave,
    dismissError
  } = useInitiativeSession();

  const [sortOrder, setSortOrder] = useState<InitiativeSort>('descending');
  const [rollDialogOpen, setRollDialogOpen] = useState(false);
  const [delayTurnDialogOpen, setDelayTurnDialogOpen] = useState(false);
  const [initiativeResults, setInitiativeResults] = useState<Array<{ name: string; roll: number; bonus: number; total: number }> | null>(null);
  const [rollOptions, setRollOptions] = useState<InitiativeRollOptions>({
    rollForEnemies: true,
    rollForParty: false,
    diceType: 'd100',
    bonus: 0
  });

  const { nextTurn, nextTurnWithoutRestIncrement } = useCombatTurns({
    session,
    sortOrder,
    updateSession,
    onTurnAdvance
  });

  // Handle external participant updates
  useEffect(() => {
    if (externalParticipantUpdate && session) {
      updateSession((prev) => ({
        ...prev,
        participants: prev.participants.map((p) =>
          p.id === externalParticipantUpdate.id ? externalParticipantUpdate : p
        ),
        updatedAt: new Date().toISOString()
      }));
    }
  }, [externalParticipantUpdate, session, updateSession]);

  // Add monsters to session (batch)
  useEffect(() => {
    if (monstersToAdd && monstersToAdd.length > 0 && session) {
      updateSession((prev) => {
        let updatedParticipants = [...prev.participants];

        // Process each monster selection
        monstersToAdd.forEach(({ monster, quantity }) => {
          for (let i = 1; i <= quantity; i++) {
            const baseRestCheck = monster.restCheck || 10;
            const restValues = monsterUtils.initializeMonsterRestValues(baseRestCheck);
            
            const uniqueName = combatEngine.getUniqueParticipantName(
              updatedParticipants,
              monster.name
            );

            const participant: InitiativeEntry = {
              id: `${monster._rank}-${monster.name}-${Date.now()}-${i}`,
              name: uniqueName,
              type: 'monster',
              initiative: 0,
              isDown: false,
              monsterId: `${monster._rank}-${monster.name}`,
              monsterData: {
                health: monster.health,
                defense: monster.defense,
                rank: monster._rank,
                maxHealth: monster.health,
                currentHealth: monster.health,
                ...restValues
              }
            };

            updatedParticipants = combatEngine.insertParticipantByInitiative(
              updatedParticipants,
              participant,
              sortOrder
            );
          }
        });

        return {
          ...prev,
          participants: updatedParticipants,
          updatedAt: new Date().toISOString()
        };
      });

      onMonstersAdded?.();
    }
  }, [monstersToAdd, session, sortOrder, updateSession, onMonstersAdded]);

  // Add party members to session
  useEffect(() => {
    if (membersToAdd && session) {
      updateSession((prev) => {
        let updatedParticipants = [...prev.participants];

        membersToAdd.forEach((member) => {
          const uniqueName = combatEngine.getUniqueParticipantName(
            updatedParticipants,
            member.name
          );

          const participant: InitiativeEntry = {
            id: `character-${member.id}-${Date.now()}`,
            name: uniqueName,
            type: 'character',
            initiative: 0,
            isDown: false,
            characterId: member.id,
            linkedStats: member.linkedStats,
            shareFileId: member.shareFileId,
            lastFetched: member.lastFetched
          };

          updatedParticipants = combatEngine.insertParticipantByInitiative(
            updatedParticipants,
            participant,
            sortOrder
          );
        });

        return {
          ...prev,
          participants: updatedParticipants,
          updatedAt: new Date().toISOString()
        };
      });

      onMembersAdded?.();
    }
  }, [membersToAdd, session, sortOrder, updateSession, onMembersAdded]);

  // Notify parent of current turn changes
  const currentParticipant = useMemo(() => {
    if (!session || !session.currentParticipantId) return null;
    return combatEngine.getCurrentParticipant(
      session.participants,
      session.currentParticipantId
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps -- session?.x optional chaining correctly narrows dependencies; ESLint cannot statically verify this pattern
  }, [session?.participants, session?.currentParticipantId]);

  useEffect(() => {
    onCurrentTurnChange?.(currentParticipant);
  }, [currentParticipant, onCurrentTurnChange]);

  // Auto-refresh linked character stats every 30 seconds
  useEffect(() => {
    if (!session || !session.isActive) return;

    const refreshLinkedCharacterStats = async () => {
      const linkedCharacters = session.participants.filter(
        p => p.type === 'character' && p.shareFileId && p.linkedStats
      );

      if (linkedCharacters.length === 0) return;

      logger.debug(`Auto-refreshing ${linkedCharacters.length} linked character(s)...`);

      // Refresh all linked characters in parallel
      const refreshPromises = linkedCharacters.map(async (participant) => {
        try {
          const stats = await fetchSharedStats(participant.shareFileId!);
          if (stats) {
            return {
              ...participant,
              linkedStats: stats,
              lastFetched: new Date().toISOString()
            };
          }
        } catch (error) {
          logger.error(`Failed to refresh stats for ${participant.name}:`, error);
        }
        return participant; // Return unchanged if refresh fails
      });

      const refreshedParticipants = await Promise.all(refreshPromises);

      // Update session with refreshed stats
      updateSession((prev) => ({
        ...prev,
        participants: prev.participants.map((p) => {
          const refreshed = refreshedParticipants.find(rp => rp.id === p.id);
          return refreshed || p;
        }),
        updatedAt: new Date().toISOString()
      }));
    };

    // Run immediately on mount if there are linked characters
    const linkedCount = session.participants.filter(
      p => p.type === 'character' && p.shareFileId
    ).length;
    
    if (linkedCount > 0) {
      refreshLinkedCharacterStats();
    }

    // Set up interval for auto-refresh
    const intervalId = setInterval(refreshLinkedCharacterStats, LINKED_STATS_REFRESH_INTERVAL_MS);

    return () => clearInterval(intervalId);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- session?.x optional chaining correctly narrows dependencies; ESLint cannot statically verify this pattern
  }, [session?.isActive, session?.participants.length, updateSession]);

  // Generate carousel and downed lists
  const carouselParticipants = useMemo(() => {
    if (!session) return [];
    const carousel = combatEngine.getCarouselOrder(
      session.participants,
      session.currentParticipantId,
      sortOrder
    );
    return combatEngine.getActiveParticipants(carousel);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- session?.x optional chaining correctly narrows dependencies; ESLint cannot statically verify this pattern
  }, [session?.participants, session?.currentParticipantId, sortOrder]);

  const downedParticipants = useMemo(() => {
    if (!session) return [];
    return combatEngine.getDownedParticipants(session.participants);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- session?.participants optional chaining correctly narrows dependency; ESLint cannot statically verify this pattern
  }, [session?.participants]);

  // Participant actions
  const handleParticipantUpdate = useCallback(
    (participantId: string, updates: Partial<InitiativeEntry>) => {
      updateSession((prev) => {
        let updatedParticipants = prev.participants.map((p) =>
          p.id === participantId ? { ...p, ...updates } : p
        );

        // If initiative changed, re-sort
        if ('initiative' in updates) {
          updatedParticipants = combatEngine.sortByInitiative(updatedParticipants, sortOrder);
        }

        // Find updated participant and notify parent
        const updatedParticipant = updatedParticipants.find((p) => p.id === participantId);
        if (updatedParticipant) {
          onParticipantUpdate?.(updatedParticipant);
        }

        return {
          ...prev,
          participants: updatedParticipants,
          updatedAt: new Date().toISOString()
        };
      });
    },
    [sortOrder, updateSession, onParticipantUpdate]
  );

  const handleParticipantRemove = useCallback(
    (participantId: string) => {
      updateSession((prev) => {
        const newParticipants = prev.participants.filter((p) => p.id !== participantId);
        
        // If removed participant was current, advance turn
        let newCurrentId = prev.currentParticipantId;
        if (participantId === prev.currentParticipantId) {
          const nextParticipant = combatEngine.getNextParticipant(
            newParticipants,
            participantId,
            sortOrder
          );
          newCurrentId = nextParticipant?.id || null;
        }

        return {
          ...prev,
          participants: newParticipants,
          currentParticipantId: newCurrentId,
          updatedAt: new Date().toISOString()
        };
      });
    },
    [sortOrder, updateSession]
  );

  const handleParticipantToggleDown = useCallback(
    (participantId: string) => {
      if (!session) return;

      const participant = session.participants.find((p) => p.id === participantId);
      if (!participant) return;

      if (participant.isDown) {
        // Mark as up
        const result = combatEngine.handleParticipantUp(session, participantId, sortOrder);
        updateSession(() => result);
      } else {
        // Mark as down
        const result = combatEngine.handleParticipantDown(session, participantId, sortOrder);
        updateSession(() => result.updatedSession);
        
        if (result.turnAdvanced) {
          onTurnAdvance?.();
        }
      }

      // Notify parent
      const updatedParticipant = session.participants.find((p) => p.id === participantId);
      if (updatedParticipant) {
        onParticipantUpdate?.({ ...updatedParticipant, isDown: !updatedParticipant.isDown });
      }
    },
    [session, sortOrder, updateSession, onTurnAdvance, onParticipantUpdate]
  );

  const handleDelayTurn = useCallback(
    (targetParticipantId: string, insertBefore: boolean) => {
      if (!session || !session.currentParticipantId) return;

      const result = combatEngine.handleDelayTurn(
        session,
        session.currentParticipantId,
        targetParticipantId,
        insertBefore,
        sortOrder
      );

      updateSession(() => result);
      setDelayTurnDialogOpen(false);
    },
    [session, sortOrder, updateSession]
  );

  // Roll initiative
  const handleRollInitiative = useCallback(() => {
    const rollResults: Array<{ name: string; roll: number; bonus: number; total: number }> = [];

    updateSession((prev) => {
      // Clear previous results — React StrictMode may double-invoke this updater
      rollResults.length = 0;

      const updatedParticipants = prev.participants.map((participant) => {
        let shouldRoll = false;

        if (participant.type === 'character' && rollOptions.rollForParty) {
          shouldRoll = true;
        } else if (participant.type === 'monster' && rollOptions.rollForEnemies) {
          shouldRoll = true;
        }

        if (shouldRoll) {
          const diceMax = rollOptions.diceType === 'd100' ? 100 : 20;
          const roll = Math.floor(Math.random() * diceMax) + 1;
          const initiative = roll + rollOptions.bonus;
          rollResults.push({ name: participant.name, roll, bonus: rollOptions.bonus, total: initiative });
          return { ...participant, initiative };
        }

        return participant;
      });

      const sorted = combatEngine.sortByInitiative(updatedParticipants, sortOrder);
      const active = combatEngine.getActiveParticipants(sorted);

      return {
        ...prev,
        participants: sorted,
        round: 1,
        currentParticipantId: active[0]?.id || null,
        updatedAt: new Date().toISOString()
      };
    });

    if (rollResults.length > 0) {
      setInitiativeResults(rollResults);
    }
  }, [rollOptions, sortOrder, updateSession]);

  // Expose global function for ParticipantDetailView
  useEffect(() => {
    (window as unknown as Record<string, unknown>).initiativeTrackerNextTurn = (skipRestIncrement = false) => {
      if (skipRestIncrement) {
        nextTurnWithoutRestIncrement();
      } else {
        nextTurn();
      }
    };

    return () => {
      delete (window as unknown as Record<string, unknown>).initiativeTrackerNextTurn;
    };
  }, [nextTurn, nextTurnWithoutRestIncrement]);

  // Loading state
  if (isLoading) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <CircularProgress />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          Loading combat session...
        </Typography>
      </Box>
    );
  }

  // No session state
  if (!session) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant="h6" gutterBottom>
          Initiative Tracker
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Start a combat session to begin tracking initiative
        </Typography>
        <Button
          variant="contained"
          startIcon={<PlayIcon />}
          onClick={createSession}
          size="large"
        >
          Start Combat
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Save Error Notification */}
      <Snackbar
        open={!!saveError}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          severity="error"
          onClose={dismissError}
          action={
            <Button color="inherit" size="small" onClick={retrySave}>
              Retry
            </Button>
          }
        >
          {saveError}
        </Alert>
      </Snackbar>

      {/* Header */}
      <Paper elevation={1} sx={{ p: 1.5, mb: 1 }}>
        {/* Round + icons row */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="h6" sx={{ whiteSpace: 'nowrap' }}>Round {session.round}</Typography>
          <Box sx={{ display: 'flex', gap: 0.5 }}>
            <Tooltip title="Roll Initiative">
              <span>
                <IconButton
                  color="primary"
                  size="small"
                  onClick={() => setRollDialogOpen(true)}
                  disabled={session.participants.length === 0}
                >
                  <RollIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title={`Sort ${sortOrder === 'descending' ? 'Ascending' : 'Descending'}`}>
              <IconButton
                color="primary"
                size="small"
                onClick={() => setSortOrder((prev) => (prev === 'descending' ? 'ascending' : 'descending'))}
              >
                {sortOrder === 'descending' ? <SortDescIcon fontSize="small" /> : <SortAscIcon fontSize="small" />}
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        {/* Combat action buttons row */}
        <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
          <Button
            variant="contained"
            startIcon={<NextTurnIcon />}
            onClick={nextTurn}
            disabled={carouselParticipants.length === 0}
            size="small"
            fullWidth
          >
            End Turn
          </Button>
          <Button
            variant="outlined"
            color="error"
            startIcon={<StopIcon />}
            onClick={deleteSession}
            size="small"
            fullWidth
          >
            End Combat
          </Button>
        </Box>

        {/* Add Participants */}
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={onAddCharacters} size="small">
            Add Party Members
          </Button>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={onAddMonsters} size="small">
            Add Monsters
          </Button>
        </Box>
      </Paper>

      {/* Initiative List */}
      <Paper elevation={1} sx={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <InitiativeList
          carouselParticipants={carouselParticipants}
          downedParticipants={downedParticipants}
          currentParticipantId={session.currentParticipantId}
          onParticipantUpdate={handleParticipantUpdate}
          onParticipantRemove={handleParticipantRemove}
          onParticipantToggleDown={handleParticipantToggleDown}
          onParticipantSelect={onParticipantSelect || (() => {})}
          onDelayTurn={() => setDelayTurnDialogOpen(true)}
        />
      </Paper>

      {/* Roll Initiative Dialog */}
      <RollInitiativeDialog
        open={rollDialogOpen}
        options={rollOptions}
        onOptionsChange={setRollOptions}
        onRoll={handleRollInitiative}
        onClose={() => setRollDialogOpen(false)}
      />

      {/* Initiative Roll Results Dialog */}
      <InitiativeResultsDialog
        open={initiativeResults !== null}
        results={initiativeResults}
        diceType={rollOptions.diceType}
        onClose={() => setInitiativeResults(null)}
      />

      {/* Delay Turn Dialog */}
      <DelayTurnDialog
        open={delayTurnDialogOpen}
        currentParticipant={
          session.currentParticipantId
            ? session.participants.find(p => p.id === session.currentParticipantId) || null
            : null
        }
        otherParticipants={carouselParticipants.filter(
          p => p.id !== session.currentParticipantId
        )}
        onClose={() => setDelayTurnDialogOpen(false)}
        onDelay={handleDelayTurn}
      />
    </Box>
  );
};

export default InitiativeTracker;
