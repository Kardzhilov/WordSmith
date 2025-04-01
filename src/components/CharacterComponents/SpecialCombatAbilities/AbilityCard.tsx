import React from 'react';
import {
  Typography,
  Box,
  Chip,
  IconButton,
  Button,
  Tooltip,
  Divider,
  List,
  ListItem,
  ListItemText
} from '@mui/material';
import { FaEdit, FaTrash, FaInfoCircle } from 'react-icons/fa';
import { GiRollingDices } from 'react-icons/gi';
import { SpecialCombatAbility } from '../../../types/SpecialCombatAbility';
import { generateAbilitySummary, getComponentsForDisplay, getHitModifier } from './utils/abilityUtils';

interface AbilityCardProps {
  ability: SpecialCombatAbility;
  isExpanded: boolean;
  availableActions: number;
  characterStamina: number;
  characterLevel: number;
  isDragging: boolean;
  isDragOver: boolean;
  onToggleExpand: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onUse: () => void;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragEnd: () => void;
  onDrop: (e: React.DragEvent<HTMLDivElement>) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => void;
  stoneModifier?: number;
  hasChannelingStone?: boolean;
}

const AbilityCard: React.FC<AbilityCardProps> = ({
  ability,
  isExpanded,
  availableActions,
  characterStamina,
  characterLevel,
  isDragging,
  isDragOver,
  onToggleExpand,
  onEdit,
  onDelete,
  onUse,
  onDragStart,
  onDragOver,
  onDragEnd,
  onDrop,
  onKeyDown,
  stoneModifier = 0,
  hasChannelingStone = true
}) => {
  // Generate summary for the ability
  const summaryText = generateAbilitySummary(ability);
  
  // Get component details
  const componentDetails = getComponentsForDisplay(ability.componentIds || []);
  
  // Calculate hit modifier using the character level
  const hitModifier = getHitModifier(ability.componentIds || [], characterLevel);

  // Helper function to determine category classification
  const getCategoryClassification = (category: 'damage' | 'effect' | 'movement'): 'primary' | 'secondary' | 'tertiary' | null => {
    const hasComponents = {
      damage: componentDetails.damage.length > 0,
      effect: componentDetails.effect.length > 0,
      movement: componentDetails.movement.length > 0
    };
    
    if (!hasComponents[category]) {
      return null;
    }

    if (ability.primaryCategory === category) {
      return 'primary';
    }

    // If no primary category or only one category with components, return null
    if (!ability.primaryCategory) {
      return null;
    }
    
    // Count categories with components
    const categoriesWithComponents = Object.values(hasComponents).filter(Boolean).length;
    
    if (categoriesWithComponents <= 1) {
      return null;
    }
    
    if (categoriesWithComponents === 2) {
      return 'secondary';
    }
    
    // For 3 categories, determine secondary vs tertiary
    if (categoriesWithComponents === 3) {
      const categories: ('damage' | 'effect' | 'movement')[] = ['damage', 'effect', 'movement'];
      const primaryIndex = categories.indexOf(ability.primaryCategory);
      const secondaryIndex = (primaryIndex + 1) % 3;
      
      if (categories[secondaryIndex] === category) {
        return 'secondary';
      } else {
        return 'tertiary';
      }
    }
    
    return null;
  };

  // Calculate modified stamina cost with channeling stone
  const getModifiedCost = () => {
    if (!hasChannelingStone) return ability.totalCost;
    
    // Black stone reduces cost by half
    if (stoneModifier === 30) {
      return Math.ceil(ability.totalCost / 2);
    }
    
    // Other stones reduce cost by their modifier
    return Math.max(1, ability.totalCost - stoneModifier);
  };

  const modifiedCost = getModifiedCost();

  return (
    <Box 
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDrop={onDrop}
      onKeyDown={onKeyDown}
      tabIndex={0}
      sx={{ 
        transition: 'all 0.2s ease',
        borderLeft: isDragOver ? '4px solid' : 'none',
        borderLeftColor: 'primary.main',
        opacity: isDragging ? 0.6 : 1,
      }}
    >
      {/* Header with ability name, collapse/expand control, and action buttons */}
      <Box 
        sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          p: 1,
          backgroundColor: theme => theme.palette.mode === 'dark' 
            ? 'rgba(255,255,255,0.05)' 
            : 'rgba(0,0,0,0.03)',
          cursor: 'pointer'
        }}
        onClick={onToggleExpand}
      >
        <Box 
          sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            flexGrow: 1,
          }}
        >
          {/* Drag handle */}
          <Tooltip title="Drag to reorder">
            <IconButton 
              size="small" 
              sx={{ 
                cursor: 'grab',
                mr: 0.5,
                '&:active': { cursor: 'grabbing' } 
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <FaInfoCircle size={16} color="action" />
            </IconButton>
          </Tooltip>
          
          {/* Ability name with expand/collapse icon */}
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {isExpanded ? 
              <FaInfoCircle size={16} color="action" style={{ marginRight: 8 }} /> : 
              <GiRollingDices size={16} color="action" style={{ marginRight: 8 }} />
            }
            <Typography variant="body1" fontWeight="medium">{ability.name}</Typography>
          </Box>
        </Box>
        
        {/* Action buttons */}
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {/* Use button */}
          <Button 
            size="small"
            variant="contained" 
            color="primary" 
            disabled={characterStamina < modifiedCost || availableActions <= 0}
            onClick={(e) => {
              e.stopPropagation();
              onUse();
            }}
            sx={{ 
              mr: 1, 
              textTransform: 'uppercase',
              fontSize: '0.7rem',
              py: 0.5,
              minWidth: 0,
              fontWeight: 'bold'
            }}
          >
            Use
          </Button>
          
          <Box sx={{ display: 'flex', ml: 'auto' }}>
            {/* Edit button */}
            <IconButton 
              size="small" 
              color="primary"
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              sx={{ mr: 0.5 }}
            >
              <FaEdit size={16} />
            </IconButton>
            
            {/* Delete button */}
            <IconButton 
              size="small" 
              color="error"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
            >
              <FaTrash size={16} />
            </IconButton>
          </Box>
        </Box>
      </Box>
      
      {/* Content section */}
      {isExpanded && (
        <Box sx={{ p: 1.5, pt: 1 }}>
          {/* Description */}
          <Typography variant="body2" sx={{ mb: 1, fontSize: '0.9rem' }}>{ability.description}</Typography>
          
          {/* Words used */}
          {ability.selectedWords && ability.selectedWords.length > 0 && (
            <Box sx={{ mb: 1 }}>
              <Typography variant="subtitle2" sx={{ fontSize: '0.85rem', mb: 0.5 }}>Words:</Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                {ability.selectedWords.map(word => (
                  <Chip 
                    key={word}
                    label={word}
                    size="small"
                    sx={{ fontSize: '0.75rem' }}
                  />
                ))}
              </Box>
            </Box>
          )}
          
          {/* Primary Category indicator */}
          {ability.primaryCategory && (
            <Box sx={{ mt: 1, mb: 1 }}>
              <Chip
                label={`Primary: ${ability.primaryCategory.charAt(0).toUpperCase() + ability.primaryCategory.slice(1)}`}
                color="secondary"
                size="small"
                sx={{ fontSize: '0.75rem' }}
              />
            </Box>
          )}
          
          {/* Component sections */}
          {componentDetails.damage.length > 0 && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" sx={{ fontSize: '0.85rem', mb: 0.5 }}>
                Damage Components
                {getCategoryClassification('damage') === 'primary' ? ' (Primary)' : 
                 getCategoryClassification('damage') === 'secondary' ? ' (Secondary)' : 
                 getCategoryClassification('damage') === 'tertiary' ? ' (Tertiary)' : ''}:
              </Typography>
              <List dense disablePadding>
                {componentDetails.damage.map(component => (
                  <ListItem key={component.id} disableGutters dense sx={{ py: 0.25 }}>
                    <ListItemText 
                      primary={
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2" fontSize="0.8rem">{component.name}</Typography>
                          <Chip 
                            label={`Cost: ${component.cost}`} 
                            size="small" 
                            variant="outlined"
                            sx={{ height: 18, '& .MuiChip-label': { px: 1, fontSize: '0.65rem' } }}
                          />
                        </Box>
                      }
                      secondary={
                        <Typography variant="caption" color="text.secondary" fontSize="0.75rem">
                          {component.description}
                        </Typography>
                      } 
                    />
                  </ListItem>
                ))}
              </List>
            </Box>
          )}
          
          {componentDetails.effect.length > 0 && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" sx={{ fontSize: '0.85rem', mb: 0.5 }}>
                Effect Components
                {getCategoryClassification('effect') === 'primary' ? ' (Primary)' : 
                 getCategoryClassification('effect') === 'secondary' ? ' (Secondary)' : 
                 getCategoryClassification('effect') === 'tertiary' ? ' (Tertiary)' : ''}:
              </Typography>
              <List dense disablePadding>
                {componentDetails.effect.map(component => (
                  <ListItem key={component.id} disableGutters dense sx={{ py: 0.25 }}>
                    <ListItemText 
                      primary={
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2" fontSize="0.8rem">{component.name}</Typography>
                          <Chip 
                            label={`Cost: ${component.cost}`}
                            size="small"
                            color="default"
                            variant="outlined"
                            sx={{ fontSize: '0.7rem', height: 20 }}
                          />
                        </Box>
                      }
                      secondary={
                        <Typography variant="caption" color="text.secondary">
                          {component.description}
                        </Typography>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            </Box>
          )}
          
          {componentDetails.movement.length > 0 && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" sx={{ fontSize: '0.85rem', mb: 0.5 }}>
                Movement Components
                {getCategoryClassification('movement') === 'primary' ? ' (Primary)' : 
                 getCategoryClassification('movement') === 'secondary' ? ' (Secondary)' : 
                 getCategoryClassification('movement') === 'tertiary' ? ' (Tertiary)' : ''}:
              </Typography>
              <List dense disablePadding>
                {componentDetails.movement.map(component => (
                  <ListItem key={component.id} disableGutters dense sx={{ py: 0.25 }}>
                    <ListItemText 
                      primary={
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2" fontSize="0.8rem">{component.name}</Typography>
                          <Chip 
                            label={`Cost: ${component.cost}`}
                            size="small"
                            color="default"
                            variant="outlined"
                            sx={{ fontSize: '0.7rem', height: 20 }}
                          />
                        </Box>
                      }
                      secondary={
                        <Typography variant="caption" color="text.secondary">
                          {component.description}
                        </Typography>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            </Box>
          )}
          
          <Divider sx={{ my: 1 }} />
          
          {/* Stats display */}
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            <Chip 
              label={`Stamina Cost: ${modifiedCost}`} 
              color="primary" 
              size="small" 
              variant="outlined"
            />
            <Chip 
              label={`Hit Modifier: ${hitModifier >= 0 ? '+' : ''}${hitModifier}`} 
              color={hitModifier >= 0 ? "success" : "error"} 
              size="small" 
              variant="outlined"
            />
            
            {availableActions <= 0 || characterStamina < modifiedCost ? (
              <Typography variant="caption" color="error" sx={{ ml: 'auto', alignSelf: 'center' }}>
                {availableActions <= 0 ? 'No actions left' : 'Not enough stamina'}
              </Typography>
            ) : null}
          </Box>
        </Box>
      )}
      
      {/* Summary view (when collapsed) */}
      {!isExpanded && (
        <Box sx={{ p: 1.5, pt: 1 }}>
          <Typography variant="body2" sx={{ fontSize: '0.85rem', color: 'text.secondary' }}>{summaryText}</Typography>
          
          <Box sx={{ display: 'flex', mt: 1, gap: 0.5 }}>
            <Chip 
              label={`Cost: ${modifiedCost}`} 
              color="primary" 
              size="small" 
              variant="outlined"
              sx={{ height: 20, '& .MuiChip-label': { px: 1, fontSize: '0.7rem' } }}
            />
            <Chip 
              label={`Hit: ${hitModifier >= 0 ? '+' : ''}${hitModifier}`} 
              color={hitModifier >= 0 ? "success" : "error"} 
              size="small" 
              variant="outlined"
              sx={{ height: 20, '& .MuiChip-label': { px: 1, fontSize: '0.7rem' } }}
            />
            
            {/* Show component types */}
            {componentDetails.damage.length > 0 && (
              <Chip 
                label="Damage" 
                size="small" 
                variant="outlined"
                sx={{ height: 20, '& .MuiChip-label': { px: 1, fontSize: '0.7rem' } }}
              />
            )}
            {componentDetails.effect.length > 0 && (
              <Chip 
                label="Effect" 
                size="small" 
                variant="outlined"
                sx={{ height: 20, '& .MuiChip-label': { px: 1, fontSize: '0.7rem' } }}
              />
            )}
            {componentDetails.movement.length > 0 && (
              <Chip 
                label="Movement" 
                size="small" 
                variant="outlined"
                sx={{ height: 20, '& .MuiChip-label': { px: 1, fontSize: '0.7rem' } }}
              />
            )}
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default AbilityCard; 