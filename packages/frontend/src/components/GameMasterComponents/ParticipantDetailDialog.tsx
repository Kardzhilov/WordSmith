import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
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
  InputAdornment
} from '@mui/material';
import {
  Close as CloseIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
  LocalHospital as HealIcon,
  Security as ShieldIcon
} from '@mui/icons-material';
import { InitiativeEntry, StatusEffect } from '../../types/Combat';

interface ParticipantDetailDialogProps {
  open: boolean;
  onClose: () => void;
  participant: InitiativeEntry | null;
  onUpdateParticipant: (participant: InitiativeEntry) => void;
}

const ParticipantDetailDialog: React.FC<ParticipantDetailDialogProps> = ({
  open,
  onClose,
  participant,
  onUpdateParticipant
}) => {
  const [damageAmount, setDamageAmount] = useState('');
  const [healAmount, setHealAmount] = useState('');
  const [newEffectName, setNewEffectName] = useState('');
  const [newEffectDescription, setNewEffectDescription] = useState('');
  const [newEffectDuration, setNewEffectDuration] = useState('');
  const [currentParticipant, setCurrentParticipant] = useState<InitiativeEntry | null>(null);

  // Update local state when participant prop changes
  useEffect(() => {
    setCurrentParticipant(participant ? { ...participant } : null);
  }, [participant]);

  // Reset form when dialog closes
  useEffect(() => {
    if (!open) {
      setDamageAmount('');
      setHealAmount('');
      setNewEffectName('');
      setNewEffectDescription('');
      setNewEffectDuration('');
    }
  }, [open]);

  if (!currentParticipant) return null;

  const currentHealth = currentParticipant.type === 'monster' && currentParticipant.monsterData
    ? currentParticipant.monsterData.currentHealth ?? currentParticipant.monsterData.health
    : undefined;

  const maxHealth = currentParticipant.type === 'monster' && currentParticipant.monsterData
    ? currentParticipant.monsterData.maxHealth ?? currentParticipant.monsterData.health
    : undefined;

  const handleDamage = () => {
    const damage = parseInt(damageAmount, 10);
    if (isNaN(damage) || damage <= 0) return;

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
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h6">
          {currentParticipant.name}
          {currentParticipant.instanceNumber && ` #${currentParticipant.instanceNumber}`}
        </Typography>
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 3 }}>
          {/* Basic Info */}
          <Box sx={{ width: "100%" }}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="subtitle1" gutterBottom>
                Basic Information
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                <Chip
                  label={currentParticipant.type === 'character' ? 'Player Character' : 'Monster'}
                  color={currentParticipant.type === 'character' ? 'primary' : 'secondary'}
                />
                {currentParticipant.isDown && (
                  <Chip label="Down" color="error" />
                )}
              </Box>
              
              {currentParticipant.type === 'monster' && currentParticipant.monsterData && (
                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                  <Chip icon={<HealIcon />} label={`HP: ${currentHealth}/${maxHealth}`} variant="outlined" />
                  <Chip icon={<ShieldIcon />} label={`DEF: ${currentParticipant.monsterData.defense}`} variant="outlined" />
                  <Chip label={`Rank ${currentParticipant.monsterData.rank}`} variant="outlined" />
                </Box>
              )}
              
              {currentParticipant.type === 'character' && currentParticipant.linkedStats && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mt: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Chip label="Live Stats Linked" size="small" color="success" />
                    {currentParticipant.lastFetched && (
                      <Typography variant="caption" color="text.secondary">
                        Updated: {new Date(currentParticipant.lastFetched).toLocaleString()}
                      </Typography>
                    )}
                  </Box>
                  
                  <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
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
                    <Chip label={`Level ${currentParticipant.linkedStats.level}`} size="small" variant="outlined" />
                    <Chip label={`${currentParticipant.linkedStats.xp} XP`} size="small" variant="outlined" />
                  </Box>
                </Box>
              )}
            </Paper>
          </Box>

          {/* Health Management - Only for monsters */}
          {currentParticipant.type === 'monster' && currentParticipant.monsterData && (
            <Box sx={{ width: "100%" }}>
              <Paper sx={{ p: 2 }}>
                <Typography variant="subtitle1" gutterBottom>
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
              </Paper>
            </Box>
          )}

          {/* Status Effects */}
          <Box sx={{ width: "100%" }}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="subtitle1" gutterBottom>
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
          </Box>
        </Box>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
};

export default ParticipantDetailDialog;
