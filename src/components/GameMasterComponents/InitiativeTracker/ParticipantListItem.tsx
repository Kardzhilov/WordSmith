/**
 * ParticipantListItem Component
 * 
 * Renders a single participant in the initiative list with:
 * - Name (inline editable)
 * - Type chip (PC/NPC)
 * - Status indicators (down, status effects count)
 * - Initiative input
 * - Monster stats (HP, DEF, Rest)
 * - Action buttons (down/up, remove)
 */

import React, { useState } from 'react';
import {
  Box,
  Typography,
  Chip,
  IconButton,
  TextField,
  Tooltip,
  ListItemButton
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Edit as EditIcon,
  AccessTime as DelayIcon
} from '@mui/icons-material';
import { GiDeadHead, GiHealing } from 'react-icons/gi';
import { InitiativeEntry } from '../../../types/Combat';

interface ParticipantListItemProps {
  participant: InitiativeEntry;
  isCurrentTurn: boolean;
  onUpdate: (updates: Partial<InitiativeEntry>) => void;
  onRemove: () => void;
  onToggleDown: () => void;
  onSelect: () => void;
  onDelayTurn?: () => void; // Optional callback for delay turn feature
}

export const ParticipantListItem: React.FC<ParticipantListItemProps> = ({
  participant,
  isCurrentTurn,
  onUpdate,
  onRemove,
  onToggleDown,
  onSelect,
  onDelayTurn
}) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [editName, setEditName] = useState(participant.name);
  
  const handleNameSave = () => {
    if (editName.trim()) {
      onUpdate({ name: editName.trim() });
    }
    setIsEditingName(false);
  };
  
  const handleNameKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleNameSave();
    } else if (e.key === 'Escape') {
      setEditName(participant.name);
      setIsEditingName(false);
    }
  };
  
  const statusEffectCount = participant.statusEffects?.length || 0;
  const hasExpiringEffect = participant.statusEffects?.some(
    effect => effect.duration === 1
  );
  
  return (
    <ListItemButton
      onClick={onSelect}
      sx={{
        backgroundColor: isCurrentTurn ? 'action.selected' : 'transparent',
        opacity: participant.isDown ? 0.6 : 1,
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
      {/* Primary Row: Name and Actions */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {isEditingName ? (
            <TextField
              size="small"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onKeyDown={handleNameKeyPress}
              onBlur={handleNameSave}
              autoFocus
              sx={{ minWidth: 150 }}
            />
          ) : (
            <>
              <Typography variant="body1" sx={{ fontWeight: isCurrentTurn ? 'bold' : 'normal' }}>
                {participant.name}
                {participant.instanceNumber && ` #${participant.instanceNumber}`}
              </Typography>
              <Tooltip title="Edit name">
                <IconButton
                  size="small"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsEditingName(true);
                  }}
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
          
          {statusEffectCount >= 1 && (
            <Chip
              label={`Effects: ${statusEffectCount}`}
              size="small"
              color={hasExpiringEffect ? 'warning' : 'info'}
              variant="outlined"
            />
          )}
          
          {participant.delayedThisTurn && (
            <Chip
              label="Delayed"
              size="small"
              color="warning"
              icon={<DelayIcon />}
            />
          )}
        </Box>
        
        {/* Action Buttons */}
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {isCurrentTurn && !participant.isDown && onDelayTurn && (
            <Tooltip title="Delay Turn">
              <IconButton
                onClick={(e) => {
                  e.stopPropagation();
                  onDelayTurn();
                }}
                color="info"
              >
                <DelayIcon />
              </IconButton>
            </Tooltip>
          )}
          
          <Tooltip title={participant.isDown ? "Mark as Up" : "Mark as Down"}>
            <IconButton
              onClick={(e) => {
                e.stopPropagation();
                onToggleDown();
              }}
              color={participant.isDown ? "success" : "warning"}
            >
              {participant.isDown ? <GiHealing /> : <GiDeadHead />}
            </IconButton>
          </Tooltip>
          
          <Tooltip title="Remove from Initiative">
            <IconButton
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              color="error"
            >
              <DeleteIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>
      
      {/* Secondary Row: Initiative and Stats */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, pl: 1 }}>
        <TextField
          size="small"
          type="number"
          value={participant.initiative}
          onChange={(e) => {
            e.stopPropagation();
            onUpdate({ initiative: parseInt(e.target.value) || 0 });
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
              color={
                participant.monsterData.currentHealth !== undefined &&
                participant.monsterData.currentHealth < (participant.monsterData.maxHealth ?? participant.monsterData.health)
                  ? 'warning'
                  : 'default'
              }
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
        
        {participant.type === 'character' && participant.linkedStats && (
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Chip
              label={`HP: ${participant.linkedStats.stats.health.current}/${participant.linkedStats.stats.health.max}`}
              size="small"
              variant="outlined"
              color={
                participant.linkedStats.stats.health.current < participant.linkedStats.stats.health.max
                  ? 'warning'
                  : 'default'
              }
            />
            <Chip
              label={`ST: ${participant.linkedStats.stats.stamina.current}/${participant.linkedStats.stats.stamina.max}`}
              size="small"
              variant="outlined"
              color="success"
            />
            <Chip
              label={`DEF: ${participant.linkedStats.stats.defence}`}
              size="small"
              variant="outlined"
            />
          </Box>
        )}
      </Box>
    </ListItemButton>
  );
};
