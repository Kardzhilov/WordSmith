import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  TextField,
  Chip,
  IconButton,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Divider,
  Paper,
  FormControl,
  InputLabel,
  OutlinedInput,
  InputAdornment,
  Button,
  CircularProgress,
  Alert,
  Tooltip
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Add as AddIcon,
  LocalHospital as HealIcon,
  Security as ShieldIcon,
  Close as CloseIcon,
  Casino as CasinoIcon
} from '@mui/icons-material';
import { TbRefresh } from 'react-icons/tb';
import { fetchSharedStats } from '../../logic/utils/linkedCharactersUtils';
import { InitiativeEntry, StatusEffect } from '../../types/Combat';
import { useCachedData } from '../../hooks/useCachedData';
import { monsterService, CombinedMonster } from '../../services/monsterService';
import { resetMonsterRest } from '../../utils/monsterUtils';
import logger from '../../utils/logger';
import type { DiceRollRequest, DiceRollResult } from '../../types/DiceRoll';
import { parseToHit } from '../../utils/diceUtils';
import DiceRollDialog from '../common/DiceRollDialog';
import DiceResultDialog from '../common/DiceResultDialog';
import AlertDialog from '../common/AlertDialog';

interface ParticipantDetailViewProps {
  participant: InitiativeEntry | null;
  onUpdateParticipant: (participant: InitiativeEntry) => void;
  onClose: () => void;
}

const ParticipantDetailView: React.FC<ParticipantDetailViewProps> = ({
  participant,
  onUpdateParticipant,
  onClose
}) => {
  const [damageAmount, setDamageAmount] = useState('');
  const [healAmount, setHealAmount] = useState('');
  const [damageModifier, setDamageModifier] = useState<'normal' | 'weakness' | 'resistance'>('normal');
  const [newEffectName, setNewEffectName] = useState('');
  const [newEffectDescription, setNewEffectDescription] = useState('');
  const [newEffectDuration, setNewEffectDuration] = useState('');
  const [currentParticipant, setCurrentParticipant] = useState<InitiativeEntry | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [rollRequest, setRollRequest] = useState<DiceRollRequest | null>(null);
  const [rollResult, setRollResult] = useState<DiceRollResult | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  const handleOpenRoll = useCallback((expression: string, label: string, prefilledModifier?: number) => {
    setRollRequest({ expression, label, prefilledModifier });
  }, []);

  const handleRollResult = useCallback((result: DiceRollResult) => {
    setRollResult(result);
  }, []);

  // Handle manual refresh of linked character stats
  const handleRefreshLinkedStats = async () => {
    if (!currentParticipant?.shareFileId || currentParticipant.type !== 'character') return;

    setIsRefreshing(true);
    try {
      const stats = await fetchSharedStats(currentParticipant.shareFileId);
      if (stats) {
        const updatedParticipant = {
          ...currentParticipant,
          linkedStats: stats,
          lastFetched: new Date().toISOString()
        };
        setCurrentParticipant(updatedParticipant);
        onUpdateParticipant(updatedParticipant);
      }
    } catch (error) {
      logger.error('Failed to refresh linked stats:', error);
      setRefreshError('Failed to refresh stats. The file may no longer be accessible.');
    } finally {
      setIsRefreshing(false);
    }
  };

  // Load monster data for bestiary display
  const {
    data: monsters,
    loading: monstersLoading,
    error: monstersError
  } = useCachedData<CombinedMonster[]>(
    () => monsterService.loadAllMonsters(),
    {
      cacheKey: 'monsters',
      cacheDuration: 10 * 60 * 1000, // 10 minutes cache
      loadImmediately: true
    }
  );

  // Update local state when participant prop changes
  useEffect(() => {
    setCurrentParticipant(participant ? { ...participant } : null);
  }, [participant]);

  // Reset form when participant changes
  useEffect(() => {
    if (!participant) {
      setDamageAmount('');
      setHealAmount('');
      setDamageModifier('normal');
      setNewEffectName('');
      setNewEffectDescription('');
      setNewEffectDuration('');
    }
  }, [participant]);

  if (!currentParticipant) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'text.secondary' }}>
        <Typography variant="h5" gutterBottom>
          Combat Management
        </Typography>
        <Typography variant="body1" sx={{ mb: 2 }}>
          Click on any participant in the initiative tracker to view their details.
        </Typography>
        <Typography variant="body2" sx={{ mb: 2 }}>
          From here you can:
        </Typography>
        <Box component="ul" sx={{ textAlign: 'left', pl: 4 }}>
          <li>Damage or heal monsters</li>
          <li>Apply status effects with custom durations</li>
          <li>View and manage current conditions</li>
          <li>View creature details from the bestiary</li>
        </Box>
        <Typography variant="body2" sx={{ mt: 2, fontStyle: 'italic' }}>
          Status effects automatically reduce in duration at the end of each round.
        </Typography>
      </Box>
    );
  }

  const currentHealth = currentParticipant.type === 'monster' && currentParticipant.monsterData
    ? currentParticipant.monsterData.currentHealth ?? currentParticipant.monsterData.health
    : undefined;

  const maxHealth = currentParticipant.type === 'monster' && currentParticipant.monsterData
    ? currentParticipant.monsterData.maxHealth ?? currentParticipant.monsterData.health
    : undefined;

  // Find the monster data from bestiary
  const monsterData = currentParticipant.type === 'monster' && currentParticipant.monsterId && monsters
    ? monsters.find(m => `${m._rank}-${m.name}` === currentParticipant.monsterId)
    : null;

  const handleDamage = () => {
    let damage = parseInt(damageAmount, 10);
    if (isNaN(damage) || damage <= 0) return;

    // Apply weakness/resistance multiplier
    if (damageModifier === 'weakness') {
      damage = damage * 2;
    } else if (damageModifier === 'resistance') {
      damage = Math.floor(damage * 0.5);
    }

    if (currentParticipant.type === 'monster' && currentParticipant.monsterData && currentHealth !== undefined) {
      const newHealth = Math.max(0, currentHealth - damage);
      const updatedParticipant = {
        ...currentParticipant,
        monsterData: {
          ...currentParticipant.monsterData,
          currentHealth: newHealth
        },
        isDown: newHealth === 0 ? true : currentParticipant.isDown
      };
      setCurrentParticipant(updatedParticipant);
      onUpdateParticipant(updatedParticipant);
    }
    setDamageAmount('');
  };

  const handleHeal = () => {
    const heal = parseInt(healAmount, 10);
    if (isNaN(heal) || heal <= 0) return;

    if (currentParticipant.type === 'monster' && currentParticipant.monsterData && currentHealth !== undefined && maxHealth !== undefined) {
      const newHealth = Math.min(maxHealth, currentHealth + heal);
      const updatedParticipant = {
        ...currentParticipant,
        monsterData: {
          ...currentParticipant.monsterData,
          currentHealth: newHealth
        },
        isDown: newHealth > 0 ? false : currentParticipant.isDown
      };
      setCurrentParticipant(updatedParticipant);
      onUpdateParticipant(updatedParticipant);
    }
    setHealAmount('');
  };

  const handleRest = () => {
    if (currentParticipant.type === 'monster' && currentParticipant.monsterData && currentParticipant.monsterData.baseRestCheck !== undefined) {
      // Reset rest to base value first
      const resetRestValue = resetMonsterRest(currentParticipant.monsterData.baseRestCheck);
      const updatedParticipant = {
        ...currentParticipant,
        monsterData: {
          ...currentParticipant.monsterData,
          currentRestCheck: resetRestValue
        }
      };
      setCurrentParticipant(updatedParticipant);
      onUpdateParticipant(updatedParticipant);
      
      // Then end the turn normally, but skip rest increment since we already reset
      const win = window as unknown as Record<string, ((skipRest: boolean) => void) | undefined>;
      if (win.initiativeTrackerNextTurn) {
        win.initiativeTrackerNextTurn(true); // skipRestIncrement = true
      }
    }
  };

  const handleAddStatusEffect = () => {
    if (!newEffectName.trim()) return;

    const duration = parseInt(newEffectDuration, 10);
    const effectDuration = isNaN(duration) ? -1 : duration; // -1 for indefinite if not a number

    const newEffect: StatusEffect = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: newEffectName.trim(),
      description: newEffectDescription.trim(),
      duration: effectDuration,
      appliedAt: new Date().toISOString()
    };

    const updatedParticipant = {
      ...currentParticipant,
      statusEffects: [...(currentParticipant.statusEffects || []), newEffect]
    };

    setCurrentParticipant(updatedParticipant);
    onUpdateParticipant(updatedParticipant);
    
    // Reset form
    setNewEffectName('');
    setNewEffectDescription('');
    setNewEffectDuration('');
  };

  const handleRemoveStatusEffect = (effectId: string) => {
    const updatedParticipant = {
      ...currentParticipant,
      statusEffects: (currentParticipant.statusEffects || []).filter(effect => effect.id !== effectId)
    };

    setCurrentParticipant(updatedParticipant);
    onUpdateParticipant(updatedParticipant);
  };

  const handleReduceEffectDuration = (effectId: string) => {
    const updatedEffects = (currentParticipant.statusEffects || []).map(effect => {
      if (effect.id === effectId && effect.duration > 0) {
        return { ...effect, duration: effect.duration - 1 };
      }
      return effect;
    }).filter(effect => effect.duration !== 0); // Remove effects that reach 0 duration

    const updatedParticipant = {
      ...currentParticipant,
      statusEffects: updatedEffects
    };

    setCurrentParticipant(updatedParticipant);
    onUpdateParticipant(updatedParticipant);
  };

  return (
    <Box sx={{ height: '100%', overflow: 'auto', p: 3 }}>
      {/* Header with close button */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h5">
          {currentParticipant.name}
          {currentParticipant.instanceNumber && ` #${currentParticipant.instanceNumber}`}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          {currentParticipant.type === 'character' && currentParticipant.shareFileId && (
            <Button
              onClick={handleRefreshLinkedStats}
              disabled={isRefreshing}
              startIcon={isRefreshing ? <CircularProgress size={16} /> : <TbRefresh />}
              variant="outlined"
              size="small"
            >
              {isRefreshing ? 'Refreshing...' : 'Refresh Stats'}
            </Button>
          )}
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
      </Box>

      {/* Basic Info */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Basic Information
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
          {currentParticipant.isDown && (
            <Chip label="Down" color="error" />
          )}
        </Box>
        
        {currentParticipant.type === 'monster' && currentParticipant.monsterData && (
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <Chip icon={<HealIcon />} label={`HP: ${currentHealth}/${maxHealth}`} variant="outlined" />
            <Chip icon={<ShieldIcon />} label={`DEF: ${currentParticipant.monsterData.defense}`} variant="outlined" />
            <Chip label={`Rank ${currentParticipant.monsterData.rank}`} variant="outlined" />
            <Chip 
              label={`Rest: ${currentParticipant.monsterData.currentRestCheck ?? currentParticipant.monsterData.baseRestCheck ?? 'N/A'}`} 
              variant="outlined" 
              color="info"
            />
          </Box>
        )}
        
        {currentParticipant.type === 'character' && currentParticipant.linkedStats && (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <Chip label="Live Stats Linked" size="small" color="success" />
              {currentParticipant.lastFetched && (
                <Typography variant="caption" color="text.secondary">
                  Updated: {new Date(currentParticipant.lastFetched).toLocaleString()}
                </Typography>
              )}
            </Box>
            
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2 }}>
              <Chip 
                icon={<HealIcon />} 
                label={`HP: ${currentParticipant.linkedStats.stats.health.current}/${currentParticipant.linkedStats.stats.health.max}`} 
                variant="outlined" 
                color="error"
              />
              <Chip 
                label={`ST: ${currentParticipant.linkedStats.stats.stamina.current}/${currentParticipant.linkedStats.stats.stamina.max}`} 
                variant="outlined" 
                color="success"
              />
              <Chip 
                icon={<ShieldIcon />} 
                label={`DEF: ${currentParticipant.linkedStats.stats.defence}`} 
                variant="outlined" 
              />
              <Chip 
                label={`RGN: ${currentParticipant.linkedStats.stats.regen}`} 
                variant="outlined" 
              />
              <Chip 
                label={`SPD: ${currentParticipant.linkedStats.stats.speed}`} 
                variant="outlined" 
              />
            </Box>
            
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Chip label={`${currentParticipant.linkedStats.species}`} size="small" variant="outlined" />
              <Chip label={`Level ${currentParticipant.linkedStats.level}`} size="small" variant="outlined" />
              <Chip label={`${currentParticipant.linkedStats.xp} XP`} size="small" variant="outlined" />
            </Box>
          </Box>
        )}
        
        {currentParticipant.type === 'character' && !currentParticipant.linkedStats && (
          <Typography variant="body2" color="text.secondary">
            No linked stats available. This character was not added with a stat share link.
          </Typography>
        )}
      </Paper>

      {/* Rest Button - Only for monsters, standalone */}
      {currentParticipant.type === 'monster' && currentParticipant.monsterData && (
        <Box sx={{ mb: 3 }}>
          <Button
            variant="contained"
            color="primary"
            onClick={handleRest}
            fullWidth
            size="large"
            sx={{ py: 1.5 }}
          >
            Rest (Reset to {currentParticipant.monsterData.baseRestCheck ?? 'Base'}) & End Turn
          </Button>
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mt: 1 }}>
            Current Rest Check: {currentParticipant.monsterData.currentRestCheck ?? currentParticipant.monsterData.baseRestCheck ?? 'N/A'}
          </Typography>
        </Box>
      )}

      {/* Health Management - Only for monsters */}
      {currentParticipant.type === 'monster' && currentParticipant.monsterData && (
        <Paper sx={{ p: 2, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Health Management
          </Typography>

          <Box sx={{ display: 'flex', gap: 2 }}>
            <FormControl variant="outlined" size="small">
              <InputLabel>Damage</InputLabel>
              <OutlinedInput
                value={damageAmount}
                onChange={(e) => setDamageAmount(e.target.value)}
                type="number"
                slotProps={{ input: { min: 0 } }}
                endAdornment={
                  <InputAdornment position="end">
                    <IconButton
                      onClick={handleDamage}
                      disabled={!damageAmount || parseInt(damageAmount) <= 0}
                      edge="end"
                      color="error"
                    >
                      Apply
                    </IconButton>
                  </InputAdornment>
                }
                label="Damage"
              />
            </FormControl>

            <FormControl variant="outlined" size="small">
              <InputLabel>Heal</InputLabel>
              <OutlinedInput
                value={healAmount}
                onChange={(e) => setHealAmount(e.target.value)}
                type="number"
                slotProps={{ input: { min: 0 } }}
                endAdornment={
                  <InputAdornment position="end">
                    <IconButton
                      onClick={handleHeal}
                      disabled={!healAmount || parseInt(healAmount) <= 0}
                      edge="end"
                      color="success"
                    >
                      Apply
                    </IconButton>
                  </InputAdornment>
                }
                label="Heal"
              />
            </FormControl>
          </Box>

          {/* Weakness/Resistance Toggles */}
          {monsterData && ((monsterData.weaknesses && monsterData.weaknesses.length > 0) || (monsterData.resistances && monsterData.resistances.length > 0)) && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Damage Modifier: {damageModifier === 'weakness' ? '2× (Weakness)' : damageModifier === 'resistance' ? '½ (Resistance)' : 'None'}
              </Typography>
              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                {monsterData.weaknesses?.map((weakness) => (
                  <Chip
                    key={`weak-${weakness}`}
                    label={`⚡ ${weakness}`}
                    size="small"
                    color={damageModifier === 'weakness' ? 'error' : 'default'}
                    variant={damageModifier === 'weakness' ? 'filled' : 'outlined'}
                    onClick={() => setDamageModifier(prev => prev === 'weakness' ? 'normal' : 'weakness')}
                    sx={{ cursor: 'pointer' }}
                  />
                ))}
                {monsterData.resistances?.map((resistance) => (
                  <Chip
                    key={`res-${resistance}`}
                    label={`🛡 ${resistance}`}
                    size="small"
                    color={damageModifier === 'resistance' ? 'info' : 'default'}
                    variant={damageModifier === 'resistance' ? 'filled' : 'outlined'}
                    onClick={() => setDamageModifier(prev => prev === 'resistance' ? 'normal' : 'resistance')}
                    sx={{ cursor: 'pointer' }}
                  />
                ))}
              </Box>
            </Box>
          )}
        </Paper>
      )}

      {/* Status Effects */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Status Effects
        </Typography>
        
        {/* Current Effects */}
        {currentParticipant.statusEffects && currentParticipant.statusEffects.length > 0 ? (
          <List dense>
            {currentParticipant.statusEffects.map((effect) => (
              <React.Fragment key={effect.id}>
                <ListItem>
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {effect.name}
                        </Typography>
                        <Chip
                          label={effect.duration === -1 ? 'Permanent' : `${effect.duration} rounds`}
                          size="small"
                          variant="outlined"
                          color={effect.duration <= 1 && effect.duration !== -1 ? 'warning' : 'default'}
                        />
                      </Box>
                    }
                    secondary={effect.description || 'No description'}
                  />
                  <ListItemSecondaryAction>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      {effect.duration > 0 && (
                        <IconButton
                          size="small"
                          onClick={() => handleReduceEffectDuration(effect.id)}
                          title="Reduce duration by 1"
                        >
                          -1
                        </IconButton>
                      )}
                      <IconButton
                        size="small"
                        onClick={() => handleRemoveStatusEffect(effect.id)}
                        color="error"
                      >
                        <DeleteIcon />
                      </IconButton>
                    </Box>
                  </ListItemSecondaryAction>
                </ListItem>
                <Divider />
              </React.Fragment>
            ))}
          </List>
        ) : (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            No active status effects
          </Typography>
        )}

        {/* Add New Effect */}
        <Box sx={{ mt: 2 }}>
          <Typography variant="body2" gutterBottom>
            Add Status Effect:
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              label="Effect Name"
              value={newEffectName}
              onChange={(e) => setNewEffectName(e.target.value)}
              size="small"
              fullWidth
            />
            <TextField
              label="Description (optional)"
              value={newEffectDescription}
              onChange={(e) => setNewEffectDescription(e.target.value)}
              size="small"
              fullWidth
              multiline
              rows={2}
            />
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <TextField
                label="Duration (rounds)"
                value={newEffectDuration}
                onChange={(e) => setNewEffectDuration(e.target.value)}
                size="small"
                type="number"
                slotProps={{ htmlInput: { min: -1 } }}
                helperText="Leave empty or -1 for permanent"
                sx={{ flex: 1 }}
              />
              <Button
                onClick={handleAddStatusEffect}
                disabled={!newEffectName.trim()}
                variant="contained"
                startIcon={<AddIcon />}
              >
                Add Effect
              </Button>
            </Box>
          </Box>
        </Box>
      </Paper>

      {/* Bestiary Information - Only for monsters */}
      {currentParticipant.type === 'monster' && (
        <Paper sx={{ p: 2, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Bestiary Information
          </Typography>
          
          {monstersLoading && (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
              <CircularProgress />
            </Box>
          )}
          
          {monstersError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              Failed to load monster data: {String(monstersError)}
            </Alert>
          )}
          
          {monsterData ? (
            <Box>
              <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                {monsterData.name}
              </Typography>
              <Typography variant="body2" sx={{ mb: 2 }}>
                {monsterData.description}
              </Typography>
              
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, mb: 2 }}>
                <Box sx={{ flex: "1 1 25%", minWidth: { xs: "50%", sm: "25%" } }}>
                  <Chip label={`Rank ${monsterData._rank}`} variant="outlined" color="primary" />
                </Box>
                <Box sx={{ flex: "1 1 25%", minWidth: { xs: "50%", sm: "25%" } }}>
                  <Chip label={`HP: ${monsterData.health}`} variant="outlined" />
                </Box>
                <Box sx={{ flex: "1 1 25%", minWidth: { xs: "50%", sm: "25%" } }}>
                  <Chip label={`DEF: ${monsterData.defense}`} variant="outlined" />
                </Box>
                <Box sx={{ flex: "1 1 25%", minWidth: { xs: "50%", sm: "25%" } }}>
                  <Chip label={`Speed: ${monsterData.speed}`} variant="outlined" />
                </Box>
              </Box>

              {monsterData.type && monsterData.type.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" sx={{ fontWeight: 'bold' }} gutterBottom>
                    Type:
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {monsterData.type.map((t, index) => (
                      <Chip key={index} label={t} size="small" variant="outlined" />
                    ))}
                  </Box>
                </Box>
              )}

              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, mb: 2 }}>
                <Box sx={{ flex: "1 1 33.33%", minWidth: { xs: "50%", sm: "33.33%" } }}>
                  <Typography variant="body2"><strong>Actions:</strong> {monsterData.actions}</Typography>
                </Box>
                <Box sx={{ flex: "1 1 33.33%", minWidth: { xs: "50%", sm: "33.33%" } }}>
                  <Typography variant="body2"><strong>Rest Check:</strong> {monsterData.restCheck}</Typography>
                </Box>
                <Box sx={{ flex: "1 1 33.33%", minWidth: { xs: "50%", sm: "33.33%" } }}>
                  <Typography variant="body2"><strong>Size:</strong> {monsterData.size}</Typography>
                </Box>
                <Box sx={{ flex: "1 1 33.33%", minWidth: { xs: "50%", sm: "33.33%" } }}>
                  <Typography variant="body2"><strong>Attitude:</strong> {monsterData.attitude}</Typography>
                </Box>
              </Box>

              {monsterData.movement_types && monsterData.movement_types.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" sx={{ fontWeight: 'bold' }} gutterBottom>
                    Movement Types:
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {monsterData.movement_types.map((movement, index) => (
                      <Chip key={index} label={movement} size="small" variant="outlined" />
                    ))}
                  </Box>
                </Box>
              )}

              {monsterData.immunities && monsterData.immunities.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" sx={{ fontWeight: 'bold' }} gutterBottom>
                    Immunities:
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {monsterData.immunities.map((immunity, index) => (
                      <Chip key={index} label={immunity} size="small" variant="outlined" color="warning" />
                    ))}
                  </Box>
                </Box>
              )}

              {monsterData.weaknesses && monsterData.weaknesses.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" sx={{ fontWeight: 'bold' }} gutterBottom>
                    Weaknesses:
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {monsterData.weaknesses.map((weakness, index) => (
                      <Chip key={index} label={weakness} size="small" color="error" />
                    ))}
                  </Box>
                </Box>
              )}

              {monsterData.resistances && monsterData.resistances.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" sx={{ fontWeight: 'bold' }} gutterBottom>
                    Resistances:
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {monsterData.resistances.map((resistance, index) => (
                      <Chip key={index} label={resistance} size="small" color="info" />
                    ))}
                  </Box>
                </Box>
              )}

              {monsterData.attacks && monsterData.attacks.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" sx={{ fontWeight: 'bold' }} gutterBottom>
                    Attacks:
                  </Typography>
                  {monsterData.attacks.map((attack, index) => (
                    <Paper key={index} variant="outlined" sx={{ p: 1, mb: 1 }}>
                      <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                        {attack.name}
                        {attack.damageType && attack.damageType !== 'Normal' && (
                          <Chip label={attack.damageType} size="small" color="warning" sx={{ ml: 1, height: 20 }} />
                        )}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}>
                        <Typography variant="body2">
                          <strong>To Hit:</strong> {attack.toHit}
                        </Typography>
                        {!/^auto$/i.test(attack.toHit.trim()) && (
                          <Tooltip title="Roll to hit">
                            <IconButton
                              size="small"
                              onClick={() => {
                                const { modifier } = parseToHit(attack.toHit);
                                handleOpenRoll('1d100', `To Hit: ${attack.name}`, modifier);
                              }}
                              aria-label={`Roll to hit for ${attack.name}`}
                              sx={{ p: 0.25 }}
                            >
                              <CasinoIcon sx={{ fontSize: 16 }} />
                            </IconButton>
                          </Tooltip>
                        )}
                        {attack.damage && (
                        <>
                        <Typography variant="body2">
                          | <strong>Damage:</strong> {attack.damage}
                        </Typography>
                        <Tooltip title="Roll damage">
                          <IconButton
                            size="small"
                            onClick={() => handleOpenRoll(attack.damage!, `Damage: ${attack.name}`)}
                            aria-label={`Roll damage for ${attack.name}`}
                            sx={{ p: 0.25 }}
                          >
                            <CasinoIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </Tooltip>
                        </>
                        )}
                        {attack.effect && (
                          <Typography variant="body2">
                            | <strong>Effect:</strong> {attack.effect}
                          </Typography>
                        )}
                        {!attack.damage && !attack.effect && (
                          <Typography variant="body2" color="text.secondary">
                            | <em>(Effect only)</em>
                          </Typography>
                        )}
                      </Box>
                      <Typography variant="body2">
                        <strong>Range:</strong> {attack.range} | <strong>Target:</strong> {attack.target} | <strong>Exertion:</strong> {attack.exertion}
                      </Typography>
                    </Paper>
                  ))}
                </Box>
              )}

              {monsterData.specialAbilities && monsterData.specialAbilities.length > 0 && (
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 'bold' }} gutterBottom>
                    Special Abilities:
                  </Typography>
                  <Box>
                    {monsterData.specialAbilities.map((ability, index) => (
                      <Typography key={index} variant="body2" sx={{ ml: 1, mb: 1 }}>
                        • {ability}
                      </Typography>
                    ))}
                  </Box>
                </Box>
              )}
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Monster data not found in bestiary.
            </Typography>
          )}
        </Paper>
      )}
      
      {/* Known Words - Only for linked characters */}
      {currentParticipant.type === 'character' && currentParticipant.linkedStats && currentParticipant.linkedStats.words && (
        <Paper sx={{ p: 2, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Known Words
          </Typography>
          
          {currentParticipant.linkedStats.words.length > 0 ? (
            <Box>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                {currentParticipant.linkedStats.words.length} word{currentParticipant.linkedStats.words.length !== 1 ? 's' : ''} known
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
                {currentParticipant.linkedStats.words.map((word: string, index: number) => (
                  <Chip key={index} label={word} size="small" variant="outlined" color="primary" />
                ))}
              </Box>
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No words learned yet.
            </Typography>
          )}
        </Paper>
      )}

      <DiceRollDialog
        open={rollRequest !== null}
        request={rollRequest}
        onResult={handleRollResult}
        onClose={() => setRollRequest(null)}
      />
      <DiceResultDialog
        open={rollResult !== null}
        result={rollResult}
        onClose={() => setRollResult(null)}
      />
      <AlertDialog
        open={refreshError !== null}
        message={refreshError ?? ''}
        severity="error"
        onClose={() => setRefreshError(null)}
      />
    </Box>
  );
};

export default ParticipantDetailView;
