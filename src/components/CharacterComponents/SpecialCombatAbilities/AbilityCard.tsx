import React, { useState } from 'react';
import {
  Typography,
  Box,
  Chip,
  IconButton,
  Button,
  Tooltip,
  FormControlLabel,
  Checkbox,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  SelectChangeEvent,
  FormHelperText
} from '@mui/material';
import CasinoIcon from '@mui/icons-material/Casino';
import { FaEdit, FaTrash, FaInfoCircle, FaStar, FaArrowsAlt } from 'react-icons/fa';
import { GiRollingDices, GiSwordWound } from 'react-icons/gi';
import DirectionsRunIcon from '@mui/icons-material/DirectionsRun';
import { MdOutlineAutoFixHigh } from 'react-icons/md';
import { SpecialCombatAbility } from '../../../types/SpecialCombatAbility';
import { getComponentsForDisplay, getHitModifier, ComponentsForDisplay, ComponentInfo } from './utils/abilityUtils';
import type { DiceRollRequest, DiceRollResult } from '../../../types/DiceRoll';
import DiceRollDialog from '../../common/DiceRollDialog';
import DiceResultDialog from '../../common/DiceResultDialog';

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
  onDragStart: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragEnd: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => void;
  onTouchStart?: (e: React.TouchEvent<HTMLDivElement>) => void;
  onTouchMove?: (e: React.TouchEvent<HTMLDivElement>) => void;
  onTouchEnd?: (e: React.TouchEvent<HTMLDivElement>) => void;
  stoneModifier?: number;
  hasChannelingStone?: boolean;
  hasFavoredAbilityFeature?: boolean;
  onSetFavoredAbility?: (abilityId: string, isFavored: boolean) => void;
  onUpdateFavoredRange?: (abilityId: string, range: string) => void;
}

// Helper function to get icon based on primary category
const getCategoryIcon = (primaryCategory?: 'damage' | 'effect' | 'movement') => {
  switch (primaryCategory) {
    case 'damage':
      return GiSwordWound;
    case 'effect':
      return MdOutlineAutoFixHigh;
    case 'movement':
      return DirectionsRunIcon;
    default:
      return GiRollingDices; // fallback to dice icon
  }
};

// Helper function to extract range name from formatted string
const extractRangeName = (rangeString?: string) => {
  if (!rangeString) return '';
  // Extract range name from format "Name (Cost: X)"
  const nameMatch = rangeString.match(/(.*?)(?:\s+\(Cost:|\s+\()/);
  return nameMatch ? nameMatch[1].trim() : rangeString;
};

// Helper function to get movement range from components
const getMovementRange = (componentDetails: ComponentsForDisplay) => {
  // Look for a range component in movement components
  const rangeComponent = componentDetails.movement.find((comp: ComponentInfo) => 
    comp.subType === 'range' || comp.name.toLowerCase().includes('range')
  );
  
  if (rangeComponent) {
    // Try to extract range from component name (e.g., "60m Range" -> "60m")
    const rangeMatch = rangeComponent.name.match(/(\d+m)/i);
    const result = rangeMatch ? rangeMatch[1] : rangeComponent.value;
    
    return result;
  }
  
  return null;
};

/**
 * Compute a damage expression from an ability's component IDs.
 * Looks for a dice component (e.g. damage_dice_d8 → "d8") and a multiplier
 * component (e.g. damage_multiplier_2x → 2), then combines them into "2d8".
 * Falls back to the ability's stored `damageBase` if available.
 */
const getDamageExpression = (ability: SpecialCombatAbility): string | null => {
  // Prefer the stored damageBase if present
  if (ability.damageBase) return ability.damageBase;

  // Derive from component IDs
  const componentIds = ability.componentIds ?? [];
  let diceSides: number | undefined;
  let multiplier = 1;

  for (const id of componentIds) {
    const diceMatch = id.match(/^damage_dice_d(\d+)$/);
    if (diceMatch) {
      diceSides = parseInt(diceMatch[1], 10);
      continue;
    }
    const multMatch = id.match(/^damage_multiplier_(\d+)x$/);
    if (multMatch) {
      multiplier = parseInt(multMatch[1], 10);
    }
  }

  if (diceSides) return `${multiplier}d${diceSides}`;
  return null;
};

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
  onDragEnd,
  onKeyDown,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  stoneModifier = 0,
  hasChannelingStone = true,
  hasFavoredAbilityFeature = false,
  onSetFavoredAbility,
  onUpdateFavoredRange
}) => {
  // Get component details
  const componentDetails = getComponentsForDisplay(ability.componentIds || []);
  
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

  // Calculate hit modifier using the character level and considering modified cost
  const getAdjustedHitModifier = () => {
    // Base calculation from original component IDs
    const baseHitModifier = getHitModifier(ability.componentIds || [], characterLevel);
    
    // If the cost has been modified by a favored ability range or channeling stone,
    // we need to adjust the hit modifier based on the new cost
    if (modifiedCost !== ability.totalCost) {
      // Using the formula: (Character Level - Current Cost) * 3
      return (characterLevel - modifiedCost) * 3;
    }
    
    return baseHitModifier;
  };
  
  const hitModifier = getAdjustedHitModifier();

  // Dice roll state
  const [rollRequest, setRollRequest] = useState<DiceRollRequest | null>(null);
  const [rollResult, setRollResult] = useState<DiceRollResult | null>(null);

  const handleOpenRoll = (expression: string, label: string, prefilledModifier?: number) => {
    setRollRequest({ expression, label, prefilledModifier });
  };

  const handleRollResult = (result: DiceRollResult) => {
    setRollResult(result);
  };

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

  // Helper function to determine category classification - preserved for future use
  /* 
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
  */

  return (
    <Box 
      onKeyDown={onKeyDown}
      tabIndex={0}
      sx={{ 
        transition: 'all 0.2s ease',
        borderLeft: isDragOver ? '4px solid' : isFavoredAbility ? '4px solid gold' : 'none',
        borderLeftColor: isDragOver ? 'primary.main' : isFavoredAbility ? 'warning.main' : undefined,
        opacity: isDragging ? 0.6 : 1,
        mb: 1.5
      }}
    >
      {/* Header with ability name, collapse/expand control, and action buttons - FIRST ROW */}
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
            <Box
              draggable
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
              sx={{ 
                mr: 0.5,
                cursor: 'grab',
                '&:active': { cursor: 'grabbing' },
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '4px',
                borderRadius: '50%',
                '&:hover': {
                  backgroundColor: 'action.hover'
                }
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <FaArrowsAlt size={16} color="action" />
            </Box>
          </Tooltip>
          
          {/* Ability name with expand/collapse icon */}
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {isExpanded ? (
              <FaInfoCircle size={16} color="action" style={{ marginRight: 8 }} />
            ) : (
              (() => {
                const IconComponent = getCategoryIcon(ability.primaryCategory);
                // If it's a react-icons icon, render with size/color props; if it's an MUI icon, render as JSX
                if (
                  IconComponent === GiSwordWound ||
                  IconComponent === MdOutlineAutoFixHigh ||
                  IconComponent === GiRollingDices
                ) {
                  return <IconComponent size={16} color="action" style={{ marginRight: 8 }} />;
                }
                // For MUI icons (like DirectionsRunIcon), render as JSX and pass fontSize/style
                return <IconComponent sx={{ fontSize: 16, mr: 1 }} />;
              })()
            )}
            <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
              {ability.name}
              {ability.primaryCategory === 'movement' && (() => {
                // Try different sources for range information
                const movementRange = getMovementRange(componentDetails);
                const favoredRange = selectedFavoredRange ? extractRangeName(selectedFavoredRange) : null;
                const abilityRange = ability.range;
                
                const displayRange = movementRange || favoredRange || abilityRange;
                
                return displayRange ? <span style={{ fontWeight: 'normal' }}> ({displayRange})</span> : null;
              })()}
              {isFavoredAbility && (
                <FaStar 
                  size={12} 
                  color="gold" 
                  style={{ marginLeft: 4, verticalAlign: 'middle' }} 
                />
              )}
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
          <IconButton 
            size="small" 
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            sx={{ mr: 0.5 }}
          >
            <FaEdit size={14} />
          </IconButton>
          
          {/* Delete button */}
          <IconButton 
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
          >
            <FaTrash size={14} />
          </IconButton>
        </Box>
      </Box>
      
      {/* SECOND ROW - Hit modifier and cost */}
      <Box 
        sx={{ 
          display: 'flex', 
          flexDirection: 'column',
          p: 1,
          pl: 2,
          pr: 2,
          pb: 1.5,
          backgroundColor: theme => theme.palette.mode === 'dark' 
            ? 'rgba(0,0,0,0.3)' 
            : 'rgba(0,0,0,0.02)',
          borderBottom: '1px solid',
          borderBottomColor: 'divider',
          cursor: 'pointer'
        }}
        onClick={onToggleExpand}
      >
        {/* Hit modifier and cost */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Typography variant="caption" sx={{ fontWeight: 'bold', mr: 0.5 }}>Hit:</Typography>
            <Typography 
              variant="caption" 
              sx={{ 
                color: hitModifier > 0 ? 'success.main' : hitModifier < 0 ? 'error.main' : 'text.secondary'
              }}
            >
              {hitModifier > 0 ? `+${hitModifier}` : hitModifier}
            </Typography>
            <Tooltip title="Roll to hit">
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenRoll('1d100', `To Hit: ${ability.name}`, hitModifier);
                }}
                aria-label={`Roll to hit for ${ability.name}`}
                sx={{ ml: 0.5, p: 0.25 }}
              >
                <CasinoIcon sx={{ fontSize: 14 }} />
              </IconButton>
            </Tooltip>
            {ability.damageBase && (
              <>
                <Typography variant="caption" sx={{ fontWeight: 'bold', ml: 1, mr: 0.5 }}>Dmg:</Typography>
                <Typography variant="caption" color="text.secondary">
                  {ability.damageBase}
                </Typography>
                <Tooltip title="Roll damage">
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenRoll(ability.damageBase!, `Damage: ${ability.name}`);
                    }}
                    aria-label={`Roll damage for ${ability.name}`}
                    sx={{ ml: 0.5, p: 0.25 }}
                  >
                    <CasinoIcon sx={{ fontSize: 14 }} />
                  </IconButton>
                </Tooltip>
              </>
            )}
            {ability.damageType && ability.damageType !== 'Normal' && (
              <Chip label={ability.damageType} size="small" color="warning" sx={{ ml: 1, height: 20 }} />
            )}
            
            <Typography variant="caption" sx={{ fontWeight: 'bold', ml: 2, mr: 0.5 }}>Cost:</Typography>
            <Typography variant="caption" color="text.secondary">
              {modifiedCost}
            </Typography>
          </Box>
          
          {/* Categories */}
          <Box sx={{ display: 'flex', gap: 0.5 }}>
            {componentDetails.damage.length > 0 && (
              <Chip 
                label="Damage" 
                size="small"
                variant="outlined"
                sx={{ height: 20, fontSize: '0.65rem' }}
              />
            )}
            {componentDetails.effect.length > 0 && (
              <Chip 
                label="Effect" 
                size="small"
                variant="outlined"
                sx={{ height: 20, fontSize: '0.65rem' }}
              />
            )}
            {componentDetails.movement.length > 0 && (
              <Chip 
                label="Movement" 
                size="small"
                variant="outlined"
                sx={{ height: 20, fontSize: '0.65rem' }}
              />
            )}
          </Box>
        </Box>
      </Box>

      {/* Expanded content */}
      {isExpanded && (
        <Box sx={{ p: 2, backgroundColor: theme => theme.palette.mode === 'dark' ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.01)' }}>
          {/* Description */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Description:
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {ability.description || "No description provided"}
            </Typography>
          </Box>

          {/* Rolls section */}
          {(() => {
            const damageExpr = getDamageExpression(ability);
            const hasRolls = damageExpr !== null;
            if (!hasRolls) return null;
            return (
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  Rolls:
                </Typography>
                <Box sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 1,
                  bgcolor: 'background.paper',
                  p: 1,
                  borderRadius: 1,
                }}>
                  {/* To Hit roll */}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Typography variant="body2" sx={{ fontWeight: 'bold' }}>To Hit:</Typography>
                    <Typography variant="body2" color="text.secondary">
                      1d100 {hitModifier >= 0 ? `+${hitModifier}` : hitModifier}
                    </Typography>
                    <Tooltip title="Roll to hit">
                      <IconButton
                        size="small"
                        onClick={() => handleOpenRoll('1d100', `To Hit: ${ability.name}`, hitModifier)}
                        aria-label={`Roll to hit for ${ability.name}`}
                        sx={{ p: 0.25 }}
                      >
                        <CasinoIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Tooltip>
                  </Box>

                  {/* Damage roll */}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Typography variant="body2" sx={{ fontWeight: 'bold' }}>Damage:</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {damageExpr}
                    </Typography>
                    <Tooltip title="Roll damage">
                      <IconButton
                        size="small"
                        onClick={() => handleOpenRoll(damageExpr, `Damage: ${ability.name}`)}
                        aria-label={`Roll damage for ${ability.name}`}
                        sx={{ p: 0.25 }}
                      >
                        <CasinoIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Box>
              </Box>
            );
          })()}
          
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
                      slotProps: {
                        paper: {
                          onClick: (e: React.MouseEvent) => e.stopPropagation(),
                          style: { zIndex: 9999 }
                        }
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
            </Box>
          </Box>
          
          {/* Selected words */}
          {ability.selectedWords && ability.selectedWords.length > 0 && (
            <Box sx={{ mb: 2 }}>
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
          
          {/* Stats */}
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Stats:
            </Typography>
            <Box sx={{ 
              display: 'grid', 
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, 
              gap: 1,
              bgcolor: 'background.paper',
              p: 1,
              borderRadius: 1
            }}>
              <Box>
                <Typography variant="caption" sx={{ fontWeight: 'bold' }}>Stamina Cost:</Typography>
                <Typography variant="body2">{modifiedCost} (Base: {ability.totalCost})</Typography>
              </Box>
              
              <Box>
                <Typography variant="caption" sx={{ fontWeight: 'bold' }}>Hit Modifier:</Typography>
                <Typography 
                  variant="body2"
                  sx={{ 
                    color: hitModifier > 0 ? 'success.main' : hitModifier < 0 ? 'error.main' : 'text.secondary'
                  }}
                >
                  {hitModifier > 0 ? `+${hitModifier}` : hitModifier}
                </Typography>
              </Box>
              
              {ability.primaryCategory && (
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 'bold' }}>Primary Category:</Typography>
                  <Typography variant="body2">{ability.primaryCategory.charAt(0).toUpperCase() + ability.primaryCategory.slice(1)}</Typography>
                </Box>
              )}
              
              {isFavoredAbility && selectedFavoredRange && (
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 'bold' }} color="warning.main">Range:</Typography>
                  <Typography variant="body2" color="warning.main">{selectedFavoredRange}</Typography>
                </Box>
              )}
            </Box>
          </Box>
        </Box>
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
    </Box>
  );
};

export default AbilityCard; 