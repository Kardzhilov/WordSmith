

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
import { InitiativeEntry, InitiativeSort, InitiativeRollOptions, StartCombatParticipant } from '../../types/Combat';
import { CombinedMonster } from '../../services/monsterService';
import { PartyMember } from '../../types/Party';
import * as monsterUtils from '../../utils/monsterUtils';
import * as combatEngine from './InitiativeTracker/combatEngine';
import { buildStartCombatEntries } from '../../logic/combat/startCombatEntries';
import { teamColor, resolveTeamLabel } from '../../logic/combat/teamPalette';
import { fetchGmCharacterProfile } from '../../services/gmCharacterProfileService';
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
  encounterCombatantsToAdd?: StartCombatParticipant[] | null;
  onMonstersAdded?: () => void;
  onMembersAdded?: () => void;
  onEncounterCombatantsAdded?: () => void;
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
  encounterCombatantsToAdd,
  onMonstersAdded,
  onMembersAdded,
  onEncounterCombatantsAdded,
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

  useEffect(() => {
    if (monstersToAdd && monstersToAdd.length > 0 && !session) {
      createSession();
      return;
    }

    if (monstersToAdd && monstersToAdd.length > 0 && session) {
      updateSession((prev) => {
        let updatedParticipants = [...prev.participants];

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
  }, [monstersToAdd, session, sortOrder, updateSession, onMonstersAdded, createSession]);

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

  useEffect(() => {
    if (!encounterCombatantsToAdd || encounterCombatantsToAdd.length === 0) return;
    if (!session) {
      createSession();
      return;
    }

    let cancelled = false;
    (async () => {
      const entries = await buildStartCombatEntries(encounterCombatantsToAdd, {
        fetchProfile: fetchGmCharacterProfile,
      });
      if (cancelled) return;

      updateSession((prev) => {
        let updatedParticipants = [...prev.participants];
        entries.forEach((entry) => {
          const uniqueName = combatEngine.getUniqueParticipantName(updatedParticipants, entry.name);
          updatedParticipants = combatEngine.insertParticipantByInitiative(
            updatedParticipants,
            { ...entry, name: uniqueName },
            sortOrder
          );
        });

        return {
          ...prev,
          participants: updatedParticipants,
          updatedAt: new Date().toISOString()
        };
      });

      onEncounterCombatantsAdded?.();
    })();

    return () => { cancelled = true; };
  }, [encounterCombatantsToAdd, session, sortOrder, updateSession, onEncounterCombatantsAdded, createSession]);

  const teamSummary = useMemo(() => {
    if (!session) return [] as Array<{ id: string; label: string; color: string; count: number }>;
    const order: string[] = [];
    const counts = new Map<string, { label: string; count: number }>();
    session.participants.forEach((participant) => {
      if (!participant.team) return;
      const existing = counts.get(participant.team);
      if (existing) {
        existing.count += 1;
      } else {
        order.push(participant.team);
        counts.set(participant.team, { label: resolveTeamLabel(participant.team, participant.teamLabel), count: 1 });
      }
    });
    return order.map((id) => {
      const entry = counts.get(id)!;
      return { id, label: entry.label, color: teamColor(id), count: entry.count };
    });
  }, [session]);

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

  useEffect(() => {
    if (!session || !session.isActive) return;

    const refreshLinkedCharacterStats = async () => {
      const linkedCharacters = session.participants.filter(
        p => p.type === 'character' && p.shareFileId && p.linkedStats
      );

      if (linkedCharacters.length === 0) return;

      logger.debug(`Auto-refreshing ${linkedCharacters.length} linked character(s)...`);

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

      updateSession((prev) => ({
        ...prev,
        participants: prev.participants.map((p) => {
          const refreshed = refreshedParticipants.find(rp => rp.id === p.id);
          return refreshed || p;
        }),
        updatedAt: new Date().toISOString()
      }));
    };

    const linkedCount = session.participants.filter(
      p => p.type === 'character' && p.shareFileId
    ).length;

    if (linkedCount > 0) {
      refreshLinkedCharacterStats();
    }

    const intervalId = setInterval(refreshLinkedCharacterStats, LINKED_STATS_REFRESH_INTERVAL_MS);

    return () => clearInterval(intervalId);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- session?.x optional chaining correctly narrows dependencies; ESLint cannot statically verify this pattern
  }, [session?.isActive, session?.participants.length, updateSession]);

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

  const handleParticipantUpdate = useCallback(
    (participantId: string, updates: Partial<InitiativeEntry>) => {
      updateSession((prev) => {
        let updatedParticipants = prev.participants.map((p) =>
          p.id === participantId ? { ...p, ...updates } : p
        );

        if ('initiative' in updates) {
          updatedParticipants = combatEngine.sortByInitiative(updatedParticipants, sortOrder);
        }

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
        const result = combatEngine.handleParticipantUp(session, participantId, sortOrder);
        updateSession(() => result);
      } else {
        const result = combatEngine.handleParticipantDown(session, participantId, sortOrder);
        updateSession(() => result.updatedSession);

        if (result.turnAdvanced) {
          onTurnAdvance?.();
        }
      }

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

  const handleRollInitiative = useCallback(() => {
    const rollResults: Array<{ name: string; roll: number; bonus: number; total: number }> = [];

    updateSession((prev) => {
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


      <Paper elevation={1} sx={{ p: 1.5, mb: 1 }}>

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


        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={onAddCharacters} size="small">
            Add Party Members
          </Button>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={onAddMonsters} size="small">
            Add Combatants
          </Button>
        </Box>

        {teamSummary.length > 0 && (
          <Box
            data-testid="combat-team-legend"
            aria-label="Combat teams"
            sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}
          >
            {teamSummary.map((team) => (
              <Box
                key={team.id}
                sx={{ display: 'flex', alignItems: 'center', gap: 0.5, px: 1, py: 0.25, borderRadius: 1, border: '1px solid', borderColor: 'divider' }}
              >
                <Box
                  aria-hidden
                  sx={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: team.color }}
                />
                <Typography variant="caption">{team.label} ({team.count})</Typography>
              </Box>
            ))}
          </Box>
        )}
      </Paper>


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


      <RollInitiativeDialog
        open={rollDialogOpen}
        options={rollOptions}
        onOptionsChange={setRollOptions}
        onRoll={handleRollInitiative}
        onClose={() => setRollDialogOpen(false)}
      />


      <InitiativeResultsDialog
        open={initiativeResults !== null}
        results={initiativeResults}
        diceType={rollOptions.diceType}
        onClose={() => setInitiativeResults(null)}
      />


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
