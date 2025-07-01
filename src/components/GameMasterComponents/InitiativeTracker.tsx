import React, { useState, useCallback, useMemo } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  TextField,
  List,
  ListItem,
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
  Grid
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
  VisibilityOff as VisibilityOffIcon
} from '@mui/icons-material';
import { InitiativeEntry, CombatSession, InitiativeSort, InitiativeRollOptions } from '../../types/Combat';
import { CombinedMonster } from '../../services/monsterService';
import { PartyMember } from '../../types/Party';

interface InitiativeTrackerProps {
  onAddCharacters: () => void;
  onAddMonsters: () => void;
  monstersToAdd?: { monster: CombinedMonster; quantity: number } | null;
  membersToAdd?: PartyMember[] | null;
  onMonstersAdded?: () => void;
  onMembersAdded?: () => void;
}

const InitiativeTracker: React.FC<InitiativeTrackerProps> = ({
  onAddCharacters,
  onAddMonsters,
  monstersToAdd,
  membersToAdd,
  onMonstersAdded,
  onMembersAdded
}) => {
  const [session, setSession] = useState<CombatSession | null>(null);
  const [sortOrder, setSortOrder] = useState<InitiativeSort>('descending');
  const [rollDialogOpen, setRollDialogOpen] = useState(false);
  const [rollOptions, setRollOptions] = useState<InitiativeRollOptions>({
    rollForEnemies: true,
    rollForParty: false,
    diceType: 'd100',
    bonus: 0
  });

  // Effect to process added monsters
  React.useEffect(() => {
    if (monstersToAdd && session) {
      const { monster, quantity } = monstersToAdd;
      
      for (let i = 1; i <= quantity; i++) {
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
            currentHealth: monster.health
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
    const newSession: CombatSession = {
      id: `combat-${Date.now()}`,
      round: 1,
      currentTurnIndex: 0,
      participants: [],
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setSession(newSession);
  }, []);

  // End the current combat session
  const endCombat = useCallback(() => {
    setSession(null);
  }, []);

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

  // Update initiative for a participant
  const updateInitiative = useCallback((participantId: string, initiative: number) => {
    if (!session) return;

    setSession(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        participants: prev.participants.map(p =>
          p.id === participantId ? { ...p, initiative } : p
        ),
        updatedAt: new Date().toISOString()
      };
    });
  }, [session]);

  // Toggle the "down" status of a participant
  const toggleDown = useCallback((participantId: string) => {
    if (!session) return;

    setSession(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        participants: prev.participants.map(p =>
          p.id === participantId ? { ...p, isDown: !p.isDown } : p
        ),
        updatedAt: new Date().toISOString()
      };
    });
  }, [session]);

  // Move to the next turn
  const nextTurn = useCallback(() => {
    if (!session) return;

    setSession(prev => {
      if (!prev) return prev;
      
      const activeParticipants = prev.participants.filter(p => !p.isDown);
      if (activeParticipants.length === 0) return prev;

      let nextIndex = prev.currentTurnIndex + 1;
      let newRound = prev.round;

      // If we've reached the end of the initiative order, go to next round
      if (nextIndex >= activeParticipants.length) {
        nextIndex = 0;
        newRound += 1;
      }

      return {
        ...prev,
        round: newRound,
        currentTurnIndex: nextIndex,
        updatedAt: new Date().toISOString()
      };
    });
  }, [session]);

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
        updatedAt: new Date().toISOString()
      };
    });

    setRollDialogOpen(false);
  }, [session, rollOptions]);

  // Sort participants by initiative
  const sortedParticipants = useMemo(() => {
    if (!session) return [];
    
    return [...session.participants].sort((a, b) => {
      if (sortOrder === 'descending') {
        return b.initiative - a.initiative;
      } else {
        return a.initiative - b.initiative;
      }
    });
  }, [session?.participants, sortOrder]);

  // Get the current turn participant
  const currentTurnParticipant = useMemo(() => {
    if (!session) return null;
    
    const activeParticipants = sortedParticipants.filter(p => !p.isDown);
    return activeParticipants[session.currentTurnIndex] || null;
  }, [session, sortedParticipants]);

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
              onClick={nextTurn}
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
                  <ListItem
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
                      gap: 1
                    }}
                  >
                    {/* Primary Content */}
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body1" fontWeight={isCurrentTurn ? 'bold' : 'normal'}>
                          {participant.name}
                          {participant.instanceNumber && ` #${participant.instanceNumber}`}
                        </Typography>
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
                            onClick={() => toggleDown(participant.id)}
                            color={participant.isDown ? "success" : "warning"}
                          >
                            {participant.isDown ? <VisibilityIcon /> : <VisibilityOffIcon />}
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Remove from Initiative">
                          <IconButton
                            onClick={() => removeParticipant(participant.id)}
                            color="error"
                          >
                            <DeleteIcon />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Box>
                    
                    {/* Secondary Content - Initiative and Stats */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, pl: 1 }}>
                      <TextField
                        size="small"
                        type="number"
                        value={participant.initiative}
                        onChange={(e) => updateInitiative(participant.id, parseInt(e.target.value) || 0)}
                        label="Initiative"
                        sx={{ width: 100 }}
                      />
                      {participant.type === 'monster' && participant.monsterData && (
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Chip
                            label={`HP: ${participant.monsterData.currentHealth || participant.monsterData.health}`}
                            size="small"
                            variant="outlined"
                          />
                          <Chip
                            label={`DEF: ${participant.monsterData.defense}`}
                            size="small"
                            variant="outlined"
                          />
                        </Box>
                      )}
                    </Box>
                  </ListItem>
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
          
          <Grid container spacing={3}>
            {/* Participants Section */}
            <Grid item xs={12}>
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
            </Grid>

            {/* Dice Type Section */}
            <Grid item xs={12} sm={6}>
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
            </Grid>

            {/* Bonus Section */}
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Initiative Bonus"
                value={rollOptions.bonus}
                onChange={(e) => setRollOptions(prev => ({ ...prev, bonus: parseInt(e.target.value) || 0 }))}
                inputProps={{ min: -50, max: 50 }}
              />
            </Grid>
          </Grid>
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
