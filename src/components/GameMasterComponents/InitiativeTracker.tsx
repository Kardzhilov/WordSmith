import React, { useState, useCallback, useMemo } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  ListItemButton,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControlLabel,
  Checkbox,
  Divider,
  Tooltip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  List,
  TextField
} from '@mui/material';
import {
  PlayArrow as PlayIcon,
  Stop as StopIcon,
  SkipNext as NextTurnIcon,
  CasinoOutlined as RollIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
  KeyboardArrowUp as SortAscIcon,
  KeyboardArrowDown as SortDescIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  Edit as EditIcon
} from '@mui/icons-material';
import { InitiativeEntry, CombatSession, InitiativeSort, InitiativeRollOptions } from '../../types/Combat';
import { CombinedMonster } from '../../services/monsterService';
import { PartyMember } from '../../types/Party';
import * as combatService from '../../services/combatService';
import * as monsterUtils from '../../utils/monsterUtils';

interface InitiativeTrackerProps {
  onAddCharacters: () => void;
  onAddMonsters: () => void;
  monstersToAdd?: { monster: CombinedMonster; quantity: number } | null;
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
  const [session, setSession] = useState<CombatSession | null>(null);
  const [sortOrder, setSortOrder] = useState<InitiativeSort>('descending');
  const [rollDialogOpen, setRollDialogOpen] = useState(false);
  const [editingParticipantId, setEditingParticipantId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState<string>('');
  const [rollOptions, setRollOptions] = useState<InitiativeRollOptions>({
    rollForEnemies: true,
    rollForParty: false,
    diceType: 'd100',
    bonus: 0
  });

  // Name editing functions
  const startEditing = useCallback((participant: InitiativeEntry) => {
    setEditingParticipantId(participant.id);
    setEditingName(participant.name);
  }, []);

  const saveEditingName = useCallback(() => {
    if (editingParticipantId && editingName.trim()) {
      updateParticipantName(editingParticipantId, editingName.trim());
    }
    setEditingParticipantId(null);
    setEditingName('');
  }, [editingParticipantId, editingName]);

  const cancelEditing = useCallback(() => {
    setEditingParticipantId(null);
    setEditingName('');
  }, []);

  const handleEditingNameKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      saveEditingName();
    } else if (e.key === 'Escape') {
      cancelEditing();
    }
  }, [saveEditingName, cancelEditing]);
  
  // Handle external participant updates
  React.useEffect(() => {
    if (externalParticipantUpdate && session) {
      setSession(prev => {
        if (!prev) return prev;
        const updatedParticipants = prev.participants.map(p =>
          p.id === externalParticipantUpdate.id ? externalParticipantUpdate : p
        );
        
        return {
          ...prev,
          participants: updatedParticipants,
          updatedAt: new Date().toISOString()
        };
      });
    }
  }, [externalParticipantUpdate, session]);

  // Load combat session on mount
  React.useEffect(() => {
    const loadSession = async () => {
      try {
        const savedSession = await combatService.loadCombatSession();
        if (savedSession) {
          setSession(savedSession);
          console.log('Loaded combat session:', savedSession);
        }
      } catch (error) {
        console.error('Failed to load combat session:', error);
      }
    };
    
    loadSession();
  }, []);

  // Save combat session whenever it changes
  React.useEffect(() => {
    const saveSession = async () => {
      if (session) {
        try {
          console.log('💾 Attempting to save combat session:', {
            id: session.id,
            round: session.round,
            currentTurnIndex: session.currentTurnIndex,
            participantCount: session.participants.length,
            isActive: session.isActive
          });
          await combatService.saveCombatSession(session);
          console.log('✅ Combat session saved successfully');
        } catch (error) {
          console.error('❌ Failed to save combat session:', error);
        }
      }
    };

    // Only save if session exists and has participants and is active (avoid saving empty/ended sessions)
    if (session && session.participants.length > 0 && session.isActive !== false) {
      console.log('⏰ Scheduling save for session in 200ms');
      const timeoutId = setTimeout(saveSession, 200); // Reduced debounce time
      return () => {
        console.log('🚫 Save cancelled (new change detected)');
        clearTimeout(timeoutId);
      };
    } else {
      console.log('⏸️ Save skipped:', {
        hasSession: !!session,
        hasParticipants: session ? session.participants.length > 0 : false,
        isActive: session?.isActive
      });
    }
  }, [session]);

  // Effect to process added monsters
  React.useEffect(() => {
    if (monstersToAdd && session) {
      const { monster, quantity } = monstersToAdd;
      
      for (let i = 1; i <= quantity; i++) {
        // Initialize rest values for the monster
        const baseRestCheck = monster.restCheck || 10;
        const restValues = monsterUtils.initializeMonsterRestValues(baseRestCheck);
        
        const participant: InitiativeEntry = {
          id: `${monster._rank}-${monster.name}-${Date.now()}-${i}`,
          name: monster.name,
          type: 'monster',
          initiative: 0,
          isDown: false,
          monsterId: `${monster._rank}-${monster.name}`,
          instanceNumber: quantity > 1 ? i : undefined,
          monsterData: {
            health: monster.health,
            defense: monster.defense,
            rank: monster._rank,
            maxHealth: monster.health,
            currentHealth: monster.health,
            ...restValues
          }
        };
        
        setSession(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            participants: [...prev.participants, participant],
            updatedAt: new Date().toISOString()
          };
        });
      }
      
      onMonstersAdded?.();
    }
  }, [monstersToAdd, session, onMonstersAdded]);

  // Effect to process added party members
  React.useEffect(() => {
    if (membersToAdd && session) {
      membersToAdd.forEach(member => {
        const participant: InitiativeEntry = {
          id: `character-${member.id}-${Date.now()}`,
          name: member.name,
          type: 'character',
          initiative: 0,
          isDown: false,
          characterId: member.id
        };
        
        setSession(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            participants: [...prev.participants, participant],
            updatedAt: new Date().toISOString()
          };
        });
      });
      
      onMembersAdded?.();
    }
  }, [membersToAdd, session, onMembersAdded]);

  // Create a new combat session
  const startCombat = useCallback(() => {
    const newSession = combatService.createCombatSession();
    setSession(newSession);
  }, []);

  // End the current combat session
  const endCombat = useCallback(async () => {
    console.log('🔴 [endCombat] End Combat button clicked');
    console.log('🔴 [endCombat] Current session state:', {
      sessionExists: !!session,
      sessionId: session?.id,
      isActive: session?.isActive,
      participantCount: session?.participants.length
    });
    
    if (session) {
      try {
        console.log('🗑️ [endCombat] Deleting combat session from Drive...');
        await combatService.deleteCombatSession();
        console.log('✅ [endCombat] Combat session ended and deleted from Drive');
      } catch (error) {
        console.error('❌ [endCombat] Failed to end combat session:', error);
      }
    } else {
      console.log('⚠️ [endCombat] No session to end');
    }
    console.log('🔄 [endCombat] Setting session to null...');
    setSession(null);
    console.log('✅ [endCombat] Combat session ended locally');
  }, [session]);

  // Remove a participant from the initiative
  const removeParticipant = useCallback((participantId: string) => {
    if (!session) return;

    setSession(prev => {
      if (!prev) return prev;
      const newParticipants = prev.participants.filter(p => p.id !== participantId);
      return {
        ...prev,
        participants: newParticipants,
        currentTurnIndex: Math.min(prev.currentTurnIndex, newParticipants.length - 1),
        updatedAt: new Date().toISOString()
      };
    });
  }, [session]);

  // Open participant detail - now calls parent callback instead of modal
  const openParticipantDetail = useCallback((participant: InitiativeEntry) => {
    onParticipantSelect?.(participant);
  }, [onParticipantSelect]);

  // Update initiative for a participant
  const updateInitiative = useCallback((participantId: string, initiative: number) => {
    if (!session) return;

    setSession(prev => {
      if (!prev) return prev;
      const updatedParticipants = prev.participants.map(p =>
        p.id === participantId ? { ...p, initiative } : p
      );
      
      // Find the updated participant and notify parent
      const updatedParticipant = updatedParticipants.find(p => p.id === participantId);
      if (updatedParticipant) {
        onParticipantUpdate?.(updatedParticipant);
      }
      
      return {
        ...prev,
        participants: updatedParticipants,
        updatedAt: new Date().toISOString()
      };
    });
  }, [session, onParticipantUpdate]);

  // Update name for a participant
  const updateParticipantName = useCallback((participantId: string, name: string) => {
    if (!session) return;

    setSession(prev => {
      if (!prev) return prev;
      const updatedParticipants = prev.participants.map(p =>
        p.id === participantId ? { ...p, name } : p
      );
      
      // Find the updated participant and notify parent
      const updatedParticipant = updatedParticipants.find(p => p.id === participantId);
      if (updatedParticipant) {
        onParticipantUpdate?.(updatedParticipant);
      }
      
      return {
        ...prev,
        participants: updatedParticipants,
        updatedAt: new Date().toISOString()
      };
    });
  }, [session, onParticipantUpdate]);

  // Toggle the "down" status of a participant
  const toggleDown = useCallback((participantId: string) => {
    if (!session) return;

    setSession(prev => {
      if (!prev) return prev;
      const updatedParticipants = prev.participants.map(p =>
        p.id === participantId ? { ...p, isDown: !p.isDown } : p
      );
      
      // Find the updated participant and notify parent
      const updatedParticipant = updatedParticipants.find(p => p.id === participantId);
      if (updatedParticipant) {
        onParticipantUpdate?.(updatedParticipant);
      }
      
      // Reset participants acted this round when someone's status changes
      // This ensures proper round tracking when participants go down/up
      return {
        ...prev,
        participants: updatedParticipants,
        participantsActedThisRound: [],
        updatedAt: new Date().toISOString()
      };
    });
  }, [session, onParticipantUpdate]);

  // The actual participant updates will be handled through the state management 
  // in CombatSubPage which maintains a reference to the participants

  // Move to the next turn
  const nextTurn = useCallback(() => {
    console.log('🔄 nextTurn called');
    if (!session) {
      console.log('❌ No session available');
      return;
    }

    setSession(prev => {
      if (!prev) {
        console.log('❌ No previous session');
        return prev;
      }
      
      console.log('📊 Current session before turn:', {
        round: prev.round,
        currentTurnIndex: prev.currentTurnIndex,
        participantCount: prev.participants.length,
        participantsActedThisRound: prev.participantsActedThisRound?.length || 0
      });
      
      // Get the standard initiative-based sort to determine current participant
      const standardSorted = [...prev.participants].sort((a, b) => {
        // First, separate active and downed participants
        if (a.isDown && !b.isDown) return 1;  // a (downed) goes after b (active)
        if (!a.isDown && b.isDown) return -1; // a (active) goes before b (downed)
        
        // If both are the same state (both active or both downed), sort by initiative
        if (sortOrder === 'descending') {
          return b.initiative - a.initiative;
        } else {
          return a.initiative - b.initiative;
        }
      });
      
      const activeParticipants = standardSorted.filter(p => !p.isDown);
      console.log('✅ Active participants:', activeParticipants.map(p => `${p.name}(${p.initiative})`));
      
      if (activeParticipants.length === 0) {
        console.log('❌ No active participants');
        return prev;
      }

      // Get the current participant who is ending their turn
      const currentParticipant = activeParticipants[prev.currentTurnIndex];
      if (!currentParticipant) {
        console.log('❌ No current participant found at index:', prev.currentTurnIndex);
        return prev;
      }
      
      console.log('🎯 Current participant ending turn:', currentParticipant.name);

      // Update participants: increment rest for monsters at end of their turn
      const updatedParticipants = prev.participants.map(participant => {
        if (participant.id === currentParticipant.id && participant.type === 'monster' && participant.monsterData) {
          // Increment rest for the monster ending their turn
          const currentRest = participant.monsterData.currentRestCheck || participant.monsterData.baseRestCheck || 10;
          const newRest = monsterUtils.incrementMonsterRest(currentRest, participant.monsterData.rank);
          return {
            ...participant,
            monsterData: {
              ...participant.monsterData,
              currentRestCheck: newRest
            }
          };
        }
        return participant;
      });

      // Track that this participant has acted this round
      const participantsActedThisRound = prev.participantsActedThisRound || [];
      const updatedParticipantsActed = [...participantsActedThisRound];
      if (!updatedParticipantsActed.includes(currentParticipant.id)) {
        updatedParticipantsActed.push(currentParticipant.id);
      }

      console.log('📝 Participants acted this round:', updatedParticipantsActed.length, 'of', activeParticipants.length);

      // Instead of modifying initiative values, we'll advance the turn index
      // The display will always show current participant at top, so current turn index cycles through the standard sorted list
      let nextIndex = (prev.currentTurnIndex + 1) % activeParticipants.length;
      console.log('➡️ Next turn index:', nextIndex, 'of', activeParticipants.length);

      let newRound = prev.round;
      let finalParticipantsActed = updatedParticipantsActed;

      // Check if this completes a round (all active participants have acted)
      const allActiveParticipantsActed = activeParticipants.every(p => updatedParticipantsActed.includes(p.id));
      
      if (allActiveParticipantsActed) {
        newRound += 1;
        finalParticipantsActed = []; // Reset for new round
        console.log('🔄 Round incremented to:', newRound, '- all participants have acted');
        
        // Reduce status effect durations at the end of each round
        const finalParticipants = updatedParticipants.map((participant: InitiativeEntry) => ({
          ...participant,
          statusEffects: (participant.statusEffects || [])
            .map((effect: any) => ({
              ...effect,
              duration: effect.duration > 0 ? effect.duration - 1 : effect.duration
            }))
            .filter((effect: any) => effect.duration !== 0) // Remove effects that reach 0
        }));

        console.log('📈 Final result (new round):', {
          round: newRound,
          currentTurnIndex: nextIndex,
          nextParticipant: activeParticipants[nextIndex]?.name || 'None',
          participantsActedThisRound: finalParticipantsActed.length
        });

        // Notify parent that turn has advanced
        onTurnAdvance?.();

        return {
          ...prev,
          participants: finalParticipants,
          round: newRound,
          currentTurnIndex: nextIndex,
          participantsActedThisRound: finalParticipantsActed,
          updatedAt: new Date().toISOString()
        };
      } else {
        console.log('📈 Final result (same round):', {
          round: newRound,
          currentTurnIndex: nextIndex,
          nextParticipant: activeParticipants[nextIndex]?.name || 'None',
          participantsActedThisRound: finalParticipantsActed.length
        });
        
        onTurnAdvance?.();

        return {
          ...prev,
          participants: updatedParticipants,
          round: newRound,
          currentTurnIndex: nextIndex,
          participantsActedThisRound: finalParticipantsActed,
          updatedAt: new Date().toISOString()
        };
      }
    });
  }, [session, onTurnAdvance, sortOrder]);

  // Move to the next turn without incrementing rest (used by Rest button)
  const nextTurnWithoutRestIncrement = useCallback(() => {
    console.log('🔄 nextTurnWithoutRestIncrement called');
    if (!session) {
      console.log('❌ No session available');
      return;
    }

    setSession(prev => {
      if (!prev) {
        console.log('❌ No previous session');
        return prev;
      }
      
      console.log('📊 Current session before turn (no rest increment):', {
        round: prev.round,
        currentTurnIndex: prev.currentTurnIndex,
        participantCount: prev.participants.length,
        participantsActedThisRound: prev.participantsActedThisRound?.length || 0
      });
      
      // Get the standard initiative-based sort to determine current participant
      const standardSorted = [...prev.participants].sort((a, b) => {
        // First, separate active and downed participants
        if (a.isDown && !b.isDown) return 1;  // a (downed) goes after b (active)
        if (!a.isDown && b.isDown) return -1; // a (active) goes before b (downed)
        
        // If both are the same state (both active or both downed), sort by initiative
        if (sortOrder === 'descending') {
          return b.initiative - a.initiative;
        } else {
          return a.initiative - b.initiative;
        }
      });
      
      const activeParticipants = standardSorted.filter(p => !p.isDown);
      
      if (activeParticipants.length === 0) {
        console.log('❌ No active participants');
        return prev;
      }

      // Get the current participant who is ending their turn
      const currentParticipant = activeParticipants[prev.currentTurnIndex];
      if (!currentParticipant) {
        console.log('❌ No current participant found at index:', prev.currentTurnIndex);
        return prev;
      }
      
      console.log('🎯 Current participant ending turn (rest already reset):', currentParticipant.name);

      // Track that this participant has acted this round
      const participantsActedThisRound = prev.participantsActedThisRound || [];
      const updatedParticipantsActed = [...participantsActedThisRound];
      if (!updatedParticipantsActed.includes(currentParticipant.id)) {
        updatedParticipantsActed.push(currentParticipant.id);
      }

      // Advance the turn index to the next participant
      let nextIndex = (prev.currentTurnIndex + 1) % activeParticipants.length;
      console.log('➡️ Next turn index:', nextIndex, 'of', activeParticipants.length);

      let newRound = prev.round;
      let finalParticipantsActed = updatedParticipantsActed;

      // Check if this completes a round (all active participants have acted)
      const allActiveParticipantsActed = activeParticipants.every(p => updatedParticipantsActed.includes(p.id));
      
      if (allActiveParticipantsActed) {
        newRound += 1;
        finalParticipantsActed = []; // Reset for new round
        console.log('🔄 Round incremented to:', newRound, '- all participants have acted');
        
        // Reduce status effect durations at the end of each round
        const finalParticipants = prev.participants.map((participant: InitiativeEntry) => ({
          ...participant,
          statusEffects: (participant.statusEffects || [])
            .map((effect: any) => ({
              ...effect,
              duration: effect.duration > 0 ? effect.duration - 1 : effect.duration
            }))
            .filter((effect: any) => effect.duration !== 0) // Remove effects that reach 0
        }));

        console.log('📈 Final result (new round, no rest increment):', {
          round: newRound,
          currentTurnIndex: nextIndex,
          nextParticipant: activeParticipants[nextIndex]?.name || 'None',
          participantsActedThisRound: finalParticipantsActed.length
        });

        // Notify parent that turn has advanced
        onTurnAdvance?.();

        return {
          ...prev,
          participants: finalParticipants,
          round: newRound,
          currentTurnIndex: nextIndex,
          participantsActedThisRound: finalParticipantsActed,
          updatedAt: new Date().toISOString()
        };
      } else {
        console.log('📈 Final result (same round, no rest increment):', {
          round: newRound,
          currentTurnIndex: nextIndex,
          nextParticipant: activeParticipants[nextIndex]?.name || 'None',
          participantsActedThisRound: finalParticipantsActed.length
        });
        
        onTurnAdvance?.();

        return {
          ...prev,
          participants: prev.participants, // No changes to participants since rest was already handled
          round: newRound,
          currentTurnIndex: nextIndex,
          participantsActedThisRound: finalParticipantsActed,
          updatedAt: new Date().toISOString()
        };
      }
    });
  }, [session, onTurnAdvance, sortOrder]);

  // Roll initiative for selected participants
  const rollInitiative = useCallback(() => {
    if (!session) return;

    setSession(prev => {
      if (!prev) return prev;
      
      const updatedParticipants = prev.participants.map(participant => {
        let shouldRoll = false;
        
        if (participant.type === 'character' && rollOptions.rollForParty) {
          shouldRoll = true;
        } else if (participant.type === 'monster' && rollOptions.rollForEnemies) {
          shouldRoll = true;
        }

        if (shouldRoll) {
          // Roll based on selected dice type and add bonus
          const diceMax = rollOptions.diceType === 'd100' ? 100 : 20;
          const roll = Math.floor(Math.random() * diceMax) + 1;
          const initiative = roll + rollOptions.bonus;
          return { ...participant, initiative };
        }
        
        return participant;
      });

      return {
        ...prev,
        participants: updatedParticipants,
        round: 1, // Reset to round 1 when rolling initiative
        currentTurnIndex: 0, // Reset turn index
        participantsActedThisRound: [], // Reset round tracking
        updatedAt: new Date().toISOString()
      };
    });

    setRollDialogOpen(false);
  }, [session, rollOptions]);

  // Sort participants with current turn participant at top, others in display order
  const sortedParticipants = useMemo(() => {
    if (!session) return [];
    
    // Get the standard initiative-based sort for determining current turn index
    const standardSorted = [...session.participants].sort((a, b) => {
      // First, separate active and downed participants
      if (a.isDown && !b.isDown) return 1;  // a (downed) goes after b (active)
      if (!a.isDown && b.isDown) return -1; // a (active) goes before b (downed)
      
      // If both are the same state (both active or both downed), sort by initiative
      if (sortOrder === 'descending') {
        return b.initiative - a.initiative;
      } else {
        return a.initiative - b.initiative;
      }
    });

    // Get active participants and current turn index
    const activeParticipants = standardSorted.filter(p => !p.isDown);
    const currentTurnIndex = session.currentTurnIndex;
    
    if (activeParticipants.length === 0) {
      return standardSorted; // No active participants, return standard sort
    }

    // For display: create a rotated view starting from current participant
    // This creates the queue behavior: [current, next, next+1, ..., previous]
    const reorderedActive = [];
    for (let i = 0; i < activeParticipants.length; i++) {
      const index = (currentTurnIndex + i) % activeParticipants.length;
      reorderedActive.push(activeParticipants[index]);
    }
    
    // Add downed participants at the end
    const downedParticipants = standardSorted.filter(p => p.isDown);
    
    return [...reorderedActive, ...downedParticipants];
  }, [session?.participants, session?.currentTurnIndex, sortOrder]);

  // Get the current turn participant
  const currentTurnParticipant = useMemo(() => {
    if (!session) return null;
    
    // Get standard sorted active participants to determine current turn by index
    const standardSorted = [...session.participants].sort((a, b) => {
      // First, separate active and downed participants
      if (a.isDown && !b.isDown) return 1;  // a (downed) goes after b (active)
      if (!a.isDown && b.isDown) return -1; // a (active) goes before b (downed)
      
      // If both are the same state (both active or both downed), sort by initiative
      if (sortOrder === 'descending') {
        return b.initiative - a.initiative;
      } else {
        return a.initiative - b.initiative;
      }
    });
    
    const activeParticipants = standardSorted.filter(p => !p.isDown);
    return activeParticipants[session.currentTurnIndex] || null;
  }, [session?.participants, session?.currentTurnIndex, sortOrder]);

  // Notify parent when current turn participant changes
  React.useEffect(() => {
    onCurrentTurnChange?.(currentTurnParticipant);
  }, [currentTurnParticipant, onCurrentTurnChange]);

  // Expose nextTurn function globally for ParticipantDetailView
  React.useEffect(() => {
    (window as any).initiativeTrackerNextTurn = (skipRestIncrement = false) => {
      if (skipRestIncrement) {
        // For Rest button - the rest has already been reset, just advance turn
        nextTurnWithoutRestIncrement();
      } else {
        // Normal turn advancement with rest increment
        nextTurn();
      }
    };

    return () => {
      delete (window as any).initiativeTrackerNextTurn;
    };
  }, [nextTurn, nextTurnWithoutRestIncrement]);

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
          onClick={startCombat}
          size="large"
        >
          Start Combat
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Paper elevation={1} sx={{ p: 2, mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6">
            Round {session.round}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Roll Initiative">
              <span>
                <IconButton
                  color="primary"
                  onClick={() => setRollDialogOpen(true)}
                  disabled={session.participants.length === 0}
                >
                  <RollIcon />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title={`Sort ${sortOrder === 'descending' ? 'Ascending' : 'Descending'}`}>
              <IconButton
                color="primary"
                onClick={() => setSortOrder(prev => prev === 'descending' ? 'ascending' : 'descending')}
              >
                {sortOrder === 'descending' ? <SortDescIcon /> : <SortAscIcon />}
              </IconButton>
            </Tooltip>
            <Button
              variant="contained"
              startIcon={<NextTurnIcon />}
              onClick={() => {
                console.log('🔘 [UI] End Turn button clicked');
                console.log('🔘 [UI] Current session state:', {
                  sessionExists: !!session,
                  round: session?.round,
                  currentTurnIndex: session?.currentTurnIndex,
                  participantCount: session?.participants.length,
                  activeParticipants: session?.participants.filter(p => !p.isDown).length
                });
                nextTurn();
                console.log('🔘 [UI] nextTurn() called, waiting for state update...');
              }}
              disabled={sortedParticipants.filter(p => !p.isDown).length === 0}
            >
              End Turn
            </Button>
            <Button
              variant="outlined"
              color="error"
              startIcon={<StopIcon />}
              onClick={endCombat}
            >
              End Combat
            </Button>
          </Box>
        </Box>

        {/* Add Participants */}
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={onAddCharacters}
            size="small"
          >
            Add Party Members
          </Button>
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={onAddMonsters}
            size="small"
          >
            Add Monsters
          </Button>
        </Box>
      </Paper>

      {/* Initiative List */}
      <Paper elevation={1} sx={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {session.participants.length === 0 ? (
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              No participants added yet. Use the buttons above to add party members or monsters.
            </Typography>
          </Box>
        ) : (
          <List sx={{ flex: 1, overflow: 'auto', p: 0 }}>
            {sortedParticipants.map((participant, index) => {
              const isCurrentTurn = participant.id === currentTurnParticipant?.id;
              const isActive = !participant.isDown;
              
              return (
                <React.Fragment key={participant.id}>
                  <ListItemButton
                    onClick={() => openParticipantDetail(participant)}
                    sx={{
                      backgroundColor: isCurrentTurn ? 'action.selected' : 'transparent',
                      opacity: isActive ? 1 : 0.6,
                      borderLeft: isCurrentTurn ? 4 : 0,
                      borderColor: 'primary.main',
                      '&:hover': {
                        backgroundColor: isCurrentTurn ? 'action.selected' : 'action.hover'
                      },
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'stretch',
                      gap: 1,
                      p: 2
                    }}
                  >
                    {/* Primary Content */}
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {editingParticipantId === participant.id ? (
                          <TextField
                            size="small"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            onKeyDown={handleEditingNameKeyPress}
                            onBlur={saveEditingName}
                            autoFocus
                            sx={{ minWidth: 150 }}
                            variant="outlined"
                          />
                        ) : (
                          <>
                            <Typography variant="body1" fontWeight={isCurrentTurn ? 'bold' : 'normal'}>
                              {participant.name}
                              {participant.instanceNumber && ` #${participant.instanceNumber}`}
                            </Typography>
                            <Tooltip title="Edit name">
                              <IconButton
                                size="small"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  startEditing(participant);
                                }}
                                sx={{ ml: 1 }}
                              >
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </>
                        )}
                        <Chip
                          label={participant.type === 'character' ? 'PC' : 'NPC'}
                          size="small"
                          color={participant.type === 'character' ? 'primary' : 'secondary'}
                          variant="outlined"
                        />
                        {participant.isDown && (
                          <Chip label="Down" size="small" color="error" />
                        )}
                      </Box>
                      
                      {/* Action Buttons */}
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Tooltip title={participant.isDown ? "Mark as Up" : "Mark as Down"}>
                          <IconButton
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleDown(participant.id);
                            }}
                            color={participant.isDown ? "success" : "warning"}
                          >
                            {participant.isDown ? <VisibilityIcon /> : <VisibilityOffIcon />}
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Remove from Initiative">
                          <IconButton
                            onClick={(e) => {
                              e.stopPropagation();
                              removeParticipant(participant.id);
                            }}
                            color="error"
                          >
                            <DeleteIcon />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Box>

                    {/* Status Effects Row */}
                    {participant.statusEffects && participant.statusEffects.length > 0 && (
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', pl: 1 }}>
                        {participant.statusEffects.map((effect) => (
                          <Chip
                            key={effect.id}
                            label={`${effect.name} (${effect.duration === -1 ? '∞' : effect.duration})`}
                            size="small"
                            color={effect.duration <= 1 && effect.duration !== -1 ? 'warning' : 'info'}
                            variant="outlined"
                          />
                        ))}
                      </Box>
                    )}
                    
                    {/* Secondary Content - Initiative and Stats */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, pl: 1 }}>
                      <TextField
                        size="small"
                        type="number"
                        value={participant.initiative}
                        onChange={(e) => {
                          e.stopPropagation();
                          updateInitiative(participant.id, parseInt(e.target.value) || 0);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        label="Initiative"
                        sx={{ width: 100 }}
                      />
                      {participant.type === 'monster' && participant.monsterData && (
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Chip
                            label={`HP: ${participant.monsterData.currentHealth ?? participant.monsterData.health}/${participant.monsterData.maxHealth ?? participant.monsterData.health}`}
                            size="small"
                            variant="outlined"
                            color={participant.monsterData.currentHealth !== undefined && participant.monsterData.currentHealth < (participant.monsterData.maxHealth ?? participant.monsterData.health) ? 'warning' : 'default'}
                          />
                          <Chip
                            label={`DEF: ${participant.monsterData.defense}`}
                            size="small"
                            variant="outlined"
                          />
                          <Chip
                            label={`Rest: ${participant.monsterData.currentRestCheck ?? participant.monsterData.baseRestCheck ?? 10}`}
                            size="small"
                            variant="outlined"
                            color="info"
                          />
                        </Box>
                      )}
                    </Box>
                  </ListItemButton>
                  {index < sortedParticipants.length - 1 && <Divider />}
                </React.Fragment>
              );
            })}
          </List>
        )}
      </Paper>

      {/* Roll Initiative Dialog */}
      <Dialog open={rollDialogOpen} onClose={() => setRollDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Roll Initiative</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Configure initiative roll settings:
          </Typography>
          
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 3 }}>
            {/* Participants Section */}
            <Box sx={{ width: "100%" }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Roll for:
              </Typography>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={rollOptions.rollForParty}
                    onChange={(e) => setRollOptions(prev => ({ ...prev, rollForParty: e.target.checked }))}
                  />
                }
                label="Party Members"
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={rollOptions.rollForEnemies}
                    onChange={(e) => setRollOptions(prev => ({ ...prev, rollForEnemies: e.target.checked }))}
                  />
                }
                label="Enemies"
              />
            </Box>

            {/* Dice Type Section */}
            <Box sx={{ flex: "1 1 50%", minWidth: { xs: "100%", sm: "50%" } }}>
              <FormControl fullWidth size="small">
                <InputLabel>Dice Type</InputLabel>
                <Select
                  value={rollOptions.diceType}
                  label="Dice Type"
                  onChange={(e) => setRollOptions(prev => ({ ...prev, diceType: e.target.value as 'd20' | 'd100' }))}
                >
                  <MenuItem value="d20">d20 (1-20)</MenuItem>
                  <MenuItem value="d100">d100 (1-100)</MenuItem>
                </Select>
              </FormControl>
            </Box>

            {/* Bonus Section */}
            <Box sx={{ flex: "1 1 50%", minWidth: { xs: "100%", sm: "50%" } }}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Initiative Bonus"
                value={rollOptions.bonus}
                onChange={(e) => setRollOptions(prev => ({ ...prev, bonus: parseInt(e.target.value) || 0 }))}
                inputProps={{ min: -50, max: 50 }}
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRollDialogOpen(false)}>Cancel</Button>
          <Button onClick={rollInitiative} variant="contained">Roll Initiative</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default InitiativeTracker;
