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
  ListItemText,
  FormControlLabel,
  Checkbox,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  SelectChangeEvent,
  FormHelperText
} from '@mui/material';
import { FaEdit, FaTrash, FaInfoCircle, FaStar, FaArrowsAlt } from 'react-icons/fa';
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
  hasFavoredAbilityFeature?: boolean;
  onSetFavoredAbility?: (abilityId: string, isFavored: boolean) => void;
  onUpdateFavoredRange?: (abilityId: string, range: string) => void;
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
  hasChannelingStone = true,
  hasFavoredAbilityFeature = false,
  onSetFavoredAbility,
  onUpdateFavoredRange
}) => {
  // Generate summary for the ability
  const summaryText = generateAbilitySummary(ability);
  
  // Get component details
  const componentDetails = getComponentsForDisplay(ability.componentIds || []);
  
  // Calculate hit modifier using the character level
  const hitModifier = getHitModifier(ability.componentIds || [], characterLevel);

  // Handle favored ability checkbox change
  const handleFavoredAbilityChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (onSetFavoredAbility) {
      onSetFavoredAbility(ability.id, event.target.checked);
    }
  };
  
  // Handle favored range selection change
  const handleFavoredRangeChange = (event: SelectChangeEvent<string>) => {
    event.stopPropagation(); // Prevent the card from collapsing
    if (onUpdateFavoredRange) {
      onUpdateFavoredRange(ability.id, event.target.value);
    }
  };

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

  // For favored abilities, determine if it can be used and what range is selected
  const isFavoredAbility = ability.isFavoredAbility === true;
  const favoredRanges = ability.favoredRanges || [];
  const selectedFavoredRange = ability.selectedFavoredRange;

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
        borderLeft: isDragOver ? '4px solid' : isFavoredAbility ? '4px solid gold' : 'none',
        borderLeftColor: isDragOver ? 'primary.main' : isFavoredAbility ? 'warning.main' : undefined,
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
            ? (isFavoredAbility ? 'rgba(255,215,0,0.1)' : 'rgba(255,255,255,0.05)')
            : (isFavoredAbility ? 'rgba(255,215,0,0.1)' : 'rgba(0,0,0,0.03)'),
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
              <FaArrowsAlt size={16} color="action" />
            </IconButton>
          </Tooltip>
          
          {/* Ability name with expand/collapse icon */}
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {isExpanded ? 
              <FaInfoCircle size={16} color="action" style={{ marginRight: 8 }} /> : 
              <GiRollingDices size={16} color="action" style={{ marginRight: 8 }} />
            }
            <Typography variant="body1" fontWeight="medium">
              {ability.name}
              {isFavoredAbility && (
                <FaStar 
                  size={12} 
                  color="gold" 
                  style={{ marginLeft: 4, verticalAlign: 'middle' }} 
                />
              )}
            </Typography>
          </Box>
          
          {/* Hit modifier and stamina cost display */}
          <Box sx={{ ml: 2, display: 'flex', alignItems: 'center' }}>
            <Typography variant="body2" color="text.secondary" sx={{ mr: 2 }}>
              <strong>Hit:</strong> {hitModifier > 0 ? `+${hitModifier}` : hitModifier}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              <strong>Cost:</strong> {modifiedCost}
            </Typography>
          </Box>
        </Box>
        
        {/* Action buttons */}
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {/* Use button */}
          <Button 
            size="small"
            variant="contained" 
            color="primary" 
            onClick={(e) => {
              e.stopPropagation();
              onUse();
            }}
            disabled={availableActions <= 0 || characterStamina < modifiedCost}
            sx={{ mr: 1, fontSize: '0.75rem' }}
          >
            Use
          </Button>
          
          {/* Edit button */}
          <Tooltip title="Edit ability">
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              sx={{ mr: 0.5 }}
            >
              <FaEdit size={16} />
            </IconButton>
          </Tooltip>
          
          {/* Delete button */}
          <Tooltip title="Delete ability">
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
          </Tooltip>
        </Box>
      </Box>
      
      {/* Expanded content */}
      {isExpanded && (
        <Box sx={{ p: 2 }}>
          {/* Ability description */}
          <Typography variant="body2" sx={{ mb: 2 }}>
            {ability.description}
          </Typography>
          
          {/* Favorited Ability UI */}
          {hasFavoredAbilityFeature && ability.primaryCategory && (
            <Box 
              sx={{ 
                display: 'flex', 
                flexDirection: 'column',
                alignItems: 'flex-start',
                p: 1, 
                mb: 2, 
                borderRadius: 1,
                bgcolor: theme => theme.palette.mode === 'dark' 
                  ? 'rgba(255,215,0,0.05)' 
                  : 'rgba(255,215,0,0.05)',
                border: '1px dashed',
                borderColor: 'warning.light'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <FormControlLabel
                control={
                  <Checkbox
                    checked={isFavoredAbility}
                    onChange={handleFavoredAbilityChange}
                    icon={<FaStar color="gray" />}
                    checkedIcon={<FaStar color="gold" />}
                  />
                }
                label={
                  <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                    Favored Ability
                  </Typography>
                }
              />
              
              {isFavoredAbility && favoredRanges.length > 0 && (
                <FormControl 
                  fullWidth 
                  size="small" 
                  sx={{ mt: 1 }}
                  onClick={(e: React.MouseEvent<HTMLDivElement>) => {
                    e.stopPropagation();
                    e.preventDefault();
                  }}
                >
                  <InputLabel id="favored-range-label">Favored Range</InputLabel>
                  <Select
                    labelId="favored-range-label"
                    id="favored-range-select"
                    value={selectedFavoredRange || favoredRanges[0]}
                    label="Favored Range"
                    onChange={(event) => {
                      event.stopPropagation();
                      handleFavoredRangeChange(event);
                    }}
                    onClick={(e: React.MouseEvent<HTMLDivElement>) => {
                      e.stopPropagation();
                      e.preventDefault();
                    }}
                    onClose={(e: React.SyntheticEvent) => {
                      e.stopPropagation();
                    }}
                    MenuProps={{
                      onClick: (e: React.MouseEvent) => e.stopPropagation(),
                      PaperProps: {
                        onClick: (e: React.MouseEvent) => e.stopPropagation(),
                        style: { zIndex: 9999 }
                      }
                    }}
                  >
                    {favoredRanges.map((range) => {
                      // Extract range name and cost from format "Name (Cost: X)"
                      const nameMatch = range.match(/(.*?)(?:\s+\(Cost:|\s+\()/);
                      const costMatch = range.match(/Cost:\s*(\d+)/);
                      
                      const name = nameMatch ? nameMatch[1].trim() : range;
                      const cost = costMatch ? parseInt(costMatch[1]) : 0;
                      
                      return (
                        <MenuItem 
                          key={range} 
                          value={range} 
                          onClick={(e: React.MouseEvent) => e.stopPropagation()}
                        >
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                            <Typography component="span">
                              {name}
                            </Typography>
                            <Typography component="span" color="text.secondary" sx={{ ml: 1, fontStyle: 'italic' }}>
                              Cost: {cost}
                            </Typography>
                          </Box>
                        </MenuItem>
                      );
                    })}
                  </Select>
                  <FormHelperText>
                    Range options for {ability.primaryCategory} abilities. 
                    Changing this will update ability components and cost.
                  </FormHelperText>
                </FormControl>
              )}
            </Box>
          )}
          
          {/* Components */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Components:
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {/* Show damage components */}
              {componentDetails.damage.map((component) => (
                <Chip 
                  key={component.id}
                  label={component.name}
                  size="small"
                  color="error"
                  variant="outlined"
                />
              ))}
              
              {/* Show effect components */}
              {componentDetails.effect.map((component) => (
                <Chip 
                  key={component.id}
                  label={component.name}
                  size="small"
                  color="info"
                  variant="outlined"
                />
              ))}
              
              {/* Show movement components */}
              {componentDetails.movement.map((component) => (
                <Chip 
                  key={component.id}
                  label={component.name}
                  size="small"
                  color="success"
                  variant="outlined"
                />
              ))}
              
              {/* Show selected words */}
              {ability.selectedWords && ability.selectedWords.length > 0 && (
                <Box sx={{ mt: 1, width: '100%' }}>
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>
                    Words:
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {ability.selectedWords.map((word, index) => (
                      <Chip 
                        key={index}
                        label={word}
                        size="small"
                        color="secondary"
                        variant="outlined"
                      />
                    ))}
                  </Box>
                </Box>
              )}
            </Box>
          </Box>
          
          {/* Stats */}
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Stats:
            </Typography>
            <List dense sx={{ bgcolor: 'background.paper' }}>
              <ListItem>
                <ListItemText 
                  primary="Stamina Cost" 
                  secondary={`${modifiedCost} (Base: ${ability.totalCost})`} 
                />
              </ListItem>
              <ListItem>
                <ListItemText 
                  primary="Success Chance" 
                  secondary={`${Math.min(95, Math.max(5, ability.successChance + hitModifier))}%`} 
                />
              </ListItem>
              {ability.primaryCategory && (
                <ListItem>
                  <ListItemText 
                    primary="Primary Category" 
                    secondary={ability.primaryCategory.charAt(0).toUpperCase() + ability.primaryCategory.slice(1)} 
                  />
                </ListItem>
              )}
              {isFavoredAbility && selectedFavoredRange && (
                <ListItem>
                  <ListItemText 
                    primary="Range" 
                    secondary={selectedFavoredRange} 
                    primaryTypographyProps={{ fontWeight: 'bold', color: 'warning.main' }}
                  />
                </ListItem>
              )}
            </List>
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default AbilityCard; 