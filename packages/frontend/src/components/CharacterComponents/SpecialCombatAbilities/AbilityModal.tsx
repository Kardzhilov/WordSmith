import React, { useState, useEffect, useMemo } from 'react';
import {
  Button,
  TextField,
  Typography,
  Chip,
  Box,
  Divider,
  FormControlLabel,
  List,
  ListItem,
  Paper,
  Modal,
  Tabs,
  Tab,
  Checkbox,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormHelperText,
  Alert,
  AlertTitle,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions
} from '@mui/material';
import { SpecialCombatAbility } from '../../../types/SpecialCombatAbility';
import type { DamageType } from '../../../types/Monster';
import { 
  getAllAbilityComponents, 
  calculateAbilityTotalCost, 
  getCategoriesWithSelectedComponents,
  getComponentsInCategory,
  isComponentExclusive,
  getComponentSubType,
  getZeroCostComponentsForCategory,
  getComponentCategory,
  getRangeOptionsForCategory,
  AbilityOptions,
  AbilityComponent,
} from './utils/abilityUtils';
import { GiSwordWound } from 'react-icons/gi';
import { MdOutlineAutoFixHigh } from 'react-icons/md';
import DirectionsRunIcon from '@mui/icons-material/DirectionsRun';
import { FaStar } from 'react-icons/fa';
import { SelectChangeEvent } from '@mui/material';

interface AbilityModalProps {
  open: boolean;
  ability: Partial<SpecialCombatAbility> | null;
  onClose: () => void;
  onSave: (ability: SpecialCombatAbility) => void;
  isEditing: boolean;
  characterWords: string[];
  hasFavoredAbilityFeature?: boolean;
}

const AbilityModal: React.FC<AbilityModalProps> = ({
  open,
  ability,
  onClose,
  onSave,
  isEditing,
  characterWords,
  hasFavoredAbilityFeature = false
}) => {
  // Generate a unique ID for new abilities
  const generateUniqueId = (): string => {
    return 'ability_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  };

  // Local state for form fields
  const [name, setName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [selectedComponentIds, setSelectedComponentIds] = useState<string[]>([]);
  
  // New state for primary category selection
  const [primaryCategory, setPrimaryCategory] = useState<'damage' | 'effect' | 'movement' | null>(null);
  
  // State for favored ability features
  const [isFavoredAbility, setIsFavoredAbility] = useState<boolean>(false);
  const [selectedFavoredRange, setSelectedFavoredRange] = useState<string>('');
  
  // Tab state
  const [currentTab, setCurrentTab] = useState<number>(0);
  
  // Get all ability components
  const allComponents = getAllAbilityComponents();
  
  // Get categories with selected components
  const selectedCategories = getCategoriesWithSelectedComponents(selectedComponentIds);
  
  // Initialize form data when modal opens
  useEffect(() => {
    if (ability) {
      setName(ability.name || '');
      setDescription(ability.description || '');
      setSelectedWords(ability.selectedWords || []);
      setSelectedComponentIds(ability.componentIds || []);
      setIsFavoredAbility(ability.isFavoredAbility || false);
      setSelectedFavoredRange(ability.selectedFavoredRange || '');
      
      // Determine primary category from existing selections if editing
      if (isEditing && ability.componentIds && ability.componentIds.length > 0) {
        if (ability.primaryCategory) {
          setPrimaryCategory(ability.primaryCategory);
        } else {
          const selectedCategories = getCategoriesWithSelectedComponents(ability.componentIds);
          if (selectedCategories.length > 0) {
            setPrimaryCategory(selectedCategories[0]);
          }
        }
      } else {
        setPrimaryCategory(null);
      }
    }
  }, [ability, isEditing]);
  
  // Add dialog state
  const [showFavoredDialog, setShowFavoredDialog] = useState(false);
  const [pendingFavoredState, setPendingFavoredState] = useState(false);
  const [oldFavoredAbility, setOldFavoredAbility] = useState<string | null>(null);
  
  // Define range options based on primary category, using the utility function
  const favoredRangeOptions = useMemo(() => {
    return getRangeOptionsForCategory(primaryCategory);
  }, [primaryCategory]);
  
  // Handle tab change
  const handleTabChange = (_: React.SyntheticEvent, newValue: number) => {
    setCurrentTab(newValue);
  };

  // Handle word selection
  const handleWordToggle = (word: string) => {
    setSelectedWords(prev => {
      if (prev.includes(word)) {
        return prev.filter(w => w !== word);
      } else {
        return [...prev, word];
      }
    });
  };

  // Handle component selection for a specific category
  const handleComponentSelection = (componentId: string, category: 'damage' | 'effect' | 'movement') => {
    // Get currently selected categories
    const selectedCategories = getCategoriesWithSelectedComponents(selectedComponentIds);
    
    // If this is the first component selected in any category and no primary category is set,
    // automatically set this category as primary
    if (primaryCategory === null && selectedCategories.length === 0) {
      setPrimaryCategory(category);
    }
    
    setSelectedComponentIds(prev => {
      let updated = [...prev];
      const isSelected = updated.includes(componentId);
      const isExclusive = isComponentExclusive(componentId);
      const componentSubType = getComponentSubType(componentId);
      
      if (isSelected) {
        // If the component is already selected, deselect it
        updated = updated.filter(id => id !== componentId);
      } else {
        // If the component is exclusive, remove any other component from the same subType
        if (isExclusive && componentSubType) {
          // Get all components from the same subType that are currently selected
          const componentsOfSameSubType = updated.filter(id => {
            const subType = getComponentSubType(id);
            return subType === componentSubType && getComponentCategory(id) === category;
          });
          
          // Remove other components of the same subType
          if (componentsOfSameSubType.length > 0) {
            updated = updated.filter(id => !componentsOfSameSubType.includes(id));
          }
        }
        
        // Add the new component
        updated.push(componentId);
        
        // Check if this is the first component selected for this category
        const categoryComponents = getComponentsInCategory(updated, category);
        const isCategoryNew = categoryComponents.length === 1 && categoryComponents[0] === componentId;
        
        // If this is a new category, auto-select all cost-0 components from this category
        // except for ones that have exclusive = true and are from the same subType as an already selected component
        if (isCategoryNew) {
          const zeroCostComponents = getZeroCostComponentsForCategory(category);
          
          zeroCostComponents.forEach(zeroComponent => {
            // Skip if already selected
            if (updated.includes(zeroComponent)) return;
            
            // Skip if this is the same component we're adding
            if (zeroComponent === componentId) return;
            
            const zeroComponentSubType = getComponentSubType(zeroComponent);
            const zeroComponentIsExclusive = isComponentExclusive(zeroComponent);
            
            // If the component is exclusive, check if we already have one from this subType
            if (zeroComponentIsExclusive && zeroComponentSubType) {
              const existingComponentOfSameSubType = updated.some(id => {
                const subType = getComponentSubType(id);
                return subType === zeroComponentSubType && getComponentCategory(id) === category;
              });
              
              // Only add if we don't already have a component of this subType
              if (!existingComponentOfSameSubType) {
                updated.push(zeroComponent);
              }
            } else {
              // Non-exclusive components can always be added
              updated.push(zeroComponent);
            }
          });
        }
      }
      
      // Check if we've removed all components from a category
      const updatedCategories = getCategoriesWithSelectedComponents(updated);
      
      // If removing the last component of the primary category, set the next one as primary
      if (!updatedCategories.includes(category) && category === primaryCategory) {
        if (updatedCategories.length > 0) {
          setPrimaryCategory(updatedCategories[0]);
        } else {
          setPrimaryCategory(null);
        }
      }
      
      return updated;
    });
  };
  
  // Handle deselection of an entire category
  const handleDeselectCategory = (category: 'damage' | 'effect' | 'movement') => {
    // Get components in this category
    const componentsInCategory = getComponentsInCategory(selectedComponentIds, category);
    
    // Remove all components from this category
    const updatedComponentIds = selectedComponentIds.filter(id => !componentsInCategory.includes(id));
    setSelectedComponentIds(updatedComponentIds);
    
    // Update primary category if needed
    if (category === primaryCategory) {
      const remainingCategories = getCategoriesWithSelectedComponents(updatedComponentIds);
      if (remainingCategories.length > 0) {
        setPrimaryCategory(remainingCategories[0]);
      } else {
        setPrimaryCategory(null);
      }
    }
  };
  
  // Handle primary category selection
  const handlePrimaryCategoryChange = (category: 'damage' | 'effect' | 'movement') => {
    setPrimaryCategory(category);
    
    // Update favored range when primary category changes
    if (isFavoredAbility && favoredRangeOptions.length > 0) {
      const newRangeOptions = getRangeOptionsForCategory(category);
      // Set first option as default if current selection is invalid for this category
      if (newRangeOptions.length > 0 && !newRangeOptions.includes(selectedFavoredRange)) {
        setSelectedFavoredRange(newRangeOptions[0]);
      }
    }
  };
  
  // Calculate total cost
  const totalCost = calculateAbilityTotalCost(selectedComponentIds, primaryCategory, selectedCategories);
  
  // Modified handle favored ability change
  const handleFavoredAbilityChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const checked = event.target.checked;
    
    // If turning on favored ability, just do it
    if (checked) {
      setIsFavoredAbility(checked);
      if (favoredRangeOptions.length > 0 && !selectedFavoredRange) {
        setSelectedFavoredRange(favoredRangeOptions[0]);
      }
    } else {
      // If turning off, show confirmation
      setPendingFavoredState(checked);
      setOldFavoredAbility(name || 'this ability');
      setShowFavoredDialog(true);
    }
  };

  // Handle favored range change
  const handleFavoredRangeChange = (event: SelectChangeEvent<string>) => {
    const newRange = event.target.value;
    setSelectedFavoredRange(newRange);
    
    // If we have a primary category, update the components to include the new range
    if (primaryCategory) {
      // Extract the range name from the formatted string "Name (Cost: X)"
      const nameMatch = newRange.match(/(.*?)(?:\s+\(Cost:|\s+\()/);
      const rangeName = nameMatch ? nameMatch[1].trim() : newRange;
      
      // Get components from the selected category
      const categoryComponents = 
        primaryCategory === 'damage' 
          ? allComponents.damage 
          : primaryCategory === 'effect' 
            ? allComponents.effect 
            : allComponents.movement;
      
      // Find the component ID for the selected range
      let newRangeComponentId = '';
      Object.entries(categoryComponents).forEach(([id, component]) => {
        if (component.subType === 'range' && component.name === rangeName) {
          newRangeComponentId = id;
        }
      });
      
      if (newRangeComponentId) {
        // Remove any existing range components for this category
        const updatedComponentIds = [...selectedComponentIds].filter(id => {
          const component = categoryComponents[id];
          return !(component && component.subType === 'range');
        });
        
        // Add the new range component
        updatedComponentIds.push(newRangeComponentId);
        setSelectedComponentIds(updatedComponentIds);
      }
    }
  };
  
  // Confirm favored ability change
  const confirmFavoredChange = () => {
    setIsFavoredAbility(pendingFavoredState);
    setShowFavoredDialog(false);
  };

  // Cancel favored ability change
  const cancelFavoredChange = () => {
    setShowFavoredDialog(false);
  };
  
  // Handle form submission
  const handleSave = () => {
    // Create ability data with a guaranteed ID
    const abilityId = ability?.id || generateUniqueId();

    // Derive damageType from selected components
    const damageTypeComponent = selectedComponentIds.find(id => {
      const comp = allComponents.damage[id];
      return comp?.subType === 'damageType';
    });
    const selectedDamageType: DamageType | undefined = damageTypeComponent
      ? (allComponents.damage[damageTypeComponent]?.value as DamageType)
      : undefined;

    const updatedAbility: SpecialCombatAbility = {
      id: abilityId,
      characterId: ability?.characterId || '',
      name,
      description,
      baseCost: 0,
      totalCost,
      successChance: 50, // Default success chance
      optionIds: [],
      componentIds: selectedComponentIds,
      selectedWords,
      ...(primaryCategory && { primaryCategory }), // Only add if not null
      ...(selectedDamageType && selectedDamageType !== 'Normal' && { damageType: selectedDamageType }),
      isFavoredAbility,
      ...(isFavoredAbility && { 
        favoredRanges: favoredRangeOptions,
        selectedFavoredRange
      })
    };
    
    onSave(updatedAbility);
    
    // Reset form
    setName('');
    setDescription('');
    setSelectedWords([]);
    setSelectedComponentIds([]);
    setPrimaryCategory(null);
    setIsFavoredAbility(false);
    setSelectedFavoredRange('');
  };
  
  // Group components by subType for better organization
  const groupComponentsBySubType = (components: AbilityOptions) => {
    const grouped: Record<string, Array<{ id: string } & AbilityComponent>> = {};
    
    Object.entries(components).forEach(([id, component]: [string, AbilityComponent]) => {
      const subType = component.subType;
      if (!grouped[subType]) {
        grouped[subType] = [];
      }
      grouped[subType].push({ id, ...component });
    });
    
    return grouped;
  };

  // Damage components grouped by subType
  const damageComponentsBySubType = groupComponentsBySubType(allComponents.damage);
  const effectComponentsBySubType = groupComponentsBySubType(allComponents.effect);
  const movementComponentsBySubType = groupComponentsBySubType(allComponents.movement);
  
  // Calculate component cost with multipliers
  const getComponentCost = (componentId: string, componentCategory: 'damage' | 'effect' | 'movement') => {
    const component = allComponents[componentCategory][componentId];
    if (!component) return 0;
    
    const baseCost = component.cost;
    const classification = getCategoryClassification(componentCategory);
    
    switch (classification) {
      case 'primary':
        return baseCost;
      case 'secondary':
        return baseCost === 0 ? 1 : baseCost * 2;
      case 'tertiary':
        return baseCost === 0 ? 2 : baseCost * 3;
      default:
        return baseCost;
    }
  };
  
  // Helper function to determine category classification
  const getCategoryClassification = (category: 'damage' | 'effect' | 'movement'): 'primary' | 'secondary' | 'tertiary' | null => {
    if (!selectedCategories.includes(category)) {
      return null;
    }

    if (primaryCategory === category) {
      return 'primary';
    }

    if (selectedCategories.length <= 1) {
      return null;
    }
    
    if (selectedCategories.length === 2) {
      return 'secondary';
    }
    
    // For 3 categories, determine secondary vs tertiary
    if (selectedCategories.length === 3 && primaryCategory) {
      const categories: ('damage' | 'effect' | 'movement')[] = ['damage', 'effect', 'movement'];
      const primaryIndex = categories.indexOf(primaryCategory);
      const secondaryIndex = (primaryIndex + 1) % 3;
      
      if (categories[secondaryIndex] === category) {
        return 'secondary';
      } else {
        return 'tertiary';
      }
    }
    
    return null;
  };

  // Helper function to get pricing text based on classification
  const getPricingText = (classification: 'primary' | 'secondary' | 'tertiary' | null): string => {
    switch (classification) {
      case 'primary':
        return 'Primary category: Base cost';
      case 'secondary':
        return 'Secondary category: 2x cost (minimum 1)';
      case 'tertiary':
        return 'Tertiary category: 3x cost (minimum 2)';
      default:
        return '';
    }
  };

  // Render tabs and their content
  const renderTabs = () => {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {/* Basic Info Section */}
        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle1" gutterBottom>
            Basic Information
          </Typography>
          <Divider sx={{ mb: 2 }} />
          
          <TextField
            label="Ability Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            fullWidth
            required
            margin="dense"
          />
          
          <TextField
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            multiline
            rows={3}
            fullWidth
            margin="dense"
          />
        </Box>

        {/* Words Section */}
        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle1" gutterBottom>
            Select Words
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Choose which of your words relate to this ability
          </Typography>
          <Divider sx={{ mb: 2 }} />
          
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {characterWords
              .filter(word => word && word.trim() !== '')
              .map((word, index) => (
                <Chip
                  key={`word-${index}-${word}`}
                  label={word}
                  onClick={() => handleWordToggle(word)}
                  color={selectedWords.includes(word) ? 'primary' : 'default'}
                  variant={selectedWords.includes(word) ? 'filled' : 'outlined'}
                  sx={{ mb: 1 }}
                />
              ))}
          </Box>
        </Box>

        {/* Primary Category Section */}
        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle1" gutterBottom>
            Primary Ability Category
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Choose the main focus of your ability. Components from other categories will cost more.
          </Typography>
          <Divider sx={{ mb: 2 }} />
          
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
            <Box sx={{ flex: "1 1 33.33%", minWidth: "33.33%" }}>
              <Button
                fullWidth
                variant={primaryCategory === 'damage' ? 'contained' : 'outlined'}
                color={primaryCategory === 'damage' ? 'primary' : 'inherit'}
                onClick={() => handlePrimaryCategoryChange('damage')}
                disabled={!selectedCategories.includes('damage')}
              >
                Damage
              </Button>
            </Box>
            <Box sx={{ flex: "1 1 33.33%", minWidth: "33.33%" }}>
              <Button
                fullWidth
                variant={primaryCategory === 'effect' ? 'contained' : 'outlined'}
                color={primaryCategory === 'effect' ? 'primary' : 'inherit'}
                onClick={() => handlePrimaryCategoryChange('effect')}
                disabled={!selectedCategories.includes('effect')}
              >
                Effect
              </Button>
            </Box>
            <Box sx={{ flex: "1 1 33.33%", minWidth: "33.33%" }}>
              <Button
                fullWidth
                variant={primaryCategory === 'movement' ? 'contained' : 'outlined'}
                color={primaryCategory === 'movement' ? 'primary' : 'inherit'}
                onClick={() => handlePrimaryCategoryChange('movement')}
                disabled={!selectedCategories.includes('movement')}
              >
                Movement
              </Button>
            </Box>
          </Box>
        </Box>

        {/* Components Section */}
        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle1" gutterBottom>
            Select Ability Components (Total Cost: {totalCost})
          </Typography>
          <Divider sx={{ mb: 2 }} />
          
          {/* Component selection tabs */}
          <Tabs 
            value={currentTab} 
            onChange={handleTabChange} 
            aria-label="ability component tabs"
            sx={{ mb: 2 }}
          >
            <Tab label="Damage" icon={<GiSwordWound />} />
            <Tab label="Effect" icon={<MdOutlineAutoFixHigh />} />
            <Tab label="Movement" icon={<DirectionsRunIcon />} />
          </Tabs>
          
          {/* Damage Components Tab Panel */}
          {currentTab === 0 && (
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="subtitle2">
                  Damage Components {getCategoryClassification('damage') === 'primary' ? '(Primary)' : 
                                    getCategoryClassification('damage') === 'secondary' ? '(Secondary)' : 
                                    getCategoryClassification('damage') === 'tertiary' ? '(Tertiary)' : ''}
                </Typography>
                
                <Button 
                  variant="outlined" 
                  color="error" 
                  size="small"
                  onClick={() => handleDeselectCategory('damage')}
                  disabled={!selectedCategories.includes('damage')}
                >
                  Deselect Category
                </Button>
              </Box>
              
              {/* Show pricing information */}
              {getCategoryClassification('damage') && (
                <Box sx={{ mb: 2, p: 1, bgcolor: 'action.hover', borderRadius: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    {getPricingText(getCategoryClassification('damage'))}
                  </Typography>
                </Box>
              )}
              
              {Object.entries(damageComponentsBySubType).map(([subType, components]) => (
                <Box key={subType} sx={{ mb: 3 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>
                    {subType.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').toUpperCase().trim()}
                  </Typography>
                  {subType === 'damageType' && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                      Non-Normal damage types multiply the total ability cost (Magic: 1.5×, others: 2×)
                    </Typography>
                  )}
                  <Paper variant="outlined" sx={{ p: 1 }}>
                    <List dense>
                      {components.map((component) => (
                        <ListItem key={component.id} dense disableGutters>
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={selectedComponentIds.includes(component.id)}
                                onChange={() => handleComponentSelection(component.id, 'damage')}
                              />
                            }
                            label={
                              <Box>
                                <Typography variant="body2" sx={{ fontWeight: selectedComponentIds.includes(component.id) ? 'bold' : 'normal' }}>
                                  {component.name}
                                  {component.costMultiplier != null && component.costMultiplier !== 1.0
                                    ? ` (${component.costMultiplier}× total cost)`
                                    : ` (Cost: ${getComponentCost(component.id, 'damage')})`
                                  }
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {component.description}
                                </Typography>
                              </Box>
                            }
                            sx={{ width: '100%' }}
                          />
                        </ListItem>
                      ))}
                    </List>
                  </Paper>
                </Box>
              ))}
            </Box>
          )}
          
          {/* Effect Components Tab Panel */}
          {currentTab === 1 && (
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="subtitle2">
                  Effect Components {getCategoryClassification('effect') === 'primary' ? '(Primary)' : 
                                    getCategoryClassification('effect') === 'secondary' ? '(Secondary)' : 
                                    getCategoryClassification('effect') === 'tertiary' ? '(Tertiary)' : ''}
                </Typography>
                
                <Button 
                  variant="outlined" 
                  color="error" 
                  size="small"
                  onClick={() => handleDeselectCategory('effect')}
                  disabled={!selectedCategories.includes('effect')}
                >
                  Deselect Category
                </Button>
              </Box>
              
              {/* Show pricing information */}
              {getCategoryClassification('effect') && (
                <Box sx={{ mb: 2, p: 1, bgcolor: 'action.hover', borderRadius: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    {getPricingText(getCategoryClassification('effect'))}
                  </Typography>
                </Box>
              )}
              
              {Object.entries(effectComponentsBySubType).map(([subType, components]) => (
                <Box key={subType} sx={{ mb: 3 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>
                    {subType.replace('_', ' ').toUpperCase()}
                  </Typography>
                  <Paper variant="outlined" sx={{ p: 1 }}>
                    <List dense>
                      {components.map((component) => (
                        <ListItem key={component.id} dense disableGutters>
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={selectedComponentIds.includes(component.id)}
                                onChange={() => handleComponentSelection(component.id, 'effect')}
                              />
                            }
                            label={
                              <Box>
                                <Typography variant="body2" sx={{ fontWeight: selectedComponentIds.includes(component.id) ? 'bold' : 'normal' }}>
                                  {component.name} (Cost: {getComponentCost(component.id, 'effect')})
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {component.description}
                                </Typography>
                              </Box>
                            }
                            sx={{ width: '100%' }}
                          />
                        </ListItem>
                      ))}
                    </List>
                  </Paper>
                </Box>
              ))}
            </Box>
          )}
          
          {/* Movement Components Tab Panel */}
          {currentTab === 2 && (
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="subtitle2">
                  Movement Components {getCategoryClassification('movement') === 'primary' ? '(Primary)' : 
                                      getCategoryClassification('movement') === 'secondary' ? '(Secondary)' : 
                                      getCategoryClassification('movement') === 'tertiary' ? '(Tertiary)' : ''}
                </Typography>
                
                <Button 
                  variant="outlined" 
                  color="error" 
                  size="small"
                  onClick={() => handleDeselectCategory('movement')}
                  disabled={!selectedCategories.includes('movement')}
                >
                  Deselect Category
                </Button>
              </Box>
              
              {/* Show pricing information */}
              {getCategoryClassification('movement') && (
                <Box sx={{ mb: 2, p: 1, bgcolor: 'action.hover', borderRadius: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    {getPricingText(getCategoryClassification('movement'))}
                  </Typography>
                </Box>
              )}
              
              {Object.entries(movementComponentsBySubType).map(([subType, components]) => (
                <Box key={subType} sx={{ mb: 3 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>
                    {subType.replace('_', ' ').toUpperCase()}
                  </Typography>
                  <Paper variant="outlined" sx={{ p: 1 }}>
                    <List dense>
                      {components.map((component) => (
                        <ListItem key={component.id} dense disableGutters>
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={selectedComponentIds.includes(component.id)}
                                onChange={() => handleComponentSelection(component.id, 'movement')}
                              />
                            }
                            label={
                              <Box>
                                <Typography variant="body2" sx={{ fontWeight: selectedComponentIds.includes(component.id) ? 'bold' : 'normal' }}>
                                  {component.name} (Cost: {getComponentCost(component.id, 'movement')})
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {component.description}
                                </Typography>
                              </Box>
                            }
                            sx={{ width: '100%' }}
                          />
                        </ListItem>
                      ))}
                    </List>
                  </Paper>
                </Box>
              ))}
            </Box>
          )}
        </Box>
        
        {/* Favored Ability Section */}
        {hasFavoredAbilityFeature && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle1" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
              <FaStar color="gold" style={{ marginRight: 8 }} />
              Favored Ability Settings
            </Typography>
            <Divider sx={{ mb: 2 }} />
            
            <FormControlLabel
              control={
                <Checkbox
                  checked={isFavoredAbility}
                  onChange={handleFavoredAbilityChange}
                  icon={<FaStar color="gray" />}
                  checkedIcon={<FaStar color="gold" />}
                />
              }
              label="Set as Favored Ability"
            />
            
            {isFavoredAbility && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Range Options
                </Typography>
                
                <FormControl fullWidth size="small">
                  <InputLabel id="favored-range-label">Range</InputLabel>
                  <Select
                    labelId="favored-range-label"
                    id="favored-range-select"
                    value={selectedFavoredRange}
                    onChange={handleFavoredRangeChange}
                    label="Range"
                  >
                    {favoredRangeOptions.map((range) => (
                      <MenuItem key={range} value={range}>
                        {range}
                      </MenuItem>
                    ))}
                  </Select>
                  <FormHelperText>
                    Select the range for this favored ability
                  </FormHelperText>
                </FormControl>
                
                <Alert severity="info" sx={{ mt: 2 }}>
                  <AlertTitle>About Favored Abilities</AlertTitle>
                  A favored ability is a special ability you have mastered. It can be used with greater efficiency and at different ranges than normal.
                </Alert>
              </Box>
            )}
          </Box>
        )}
        
        {/* Summary */}
        <Box sx={{ 
          mt: 2, 
          p: 2, 
          bgcolor: theme => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)', 
          borderRadius: 1 
        }}>
          <Typography variant="subtitle1" gutterBottom>Ability Summary</Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
            <Box sx={{ flex: "1 1 50%", minWidth: { xs: "100%", sm: "50%" } }}>
              <Chip label={`Words: ${selectedWords.length}`} sx={{ mr: 1, mb: 1 }} />
              <Chip label={`Components: ${selectedComponentIds.length}`} sx={{ mr: 1, mb: 1 }} />
              <Chip label={`Total Cost: ${totalCost}`} color="primary" sx={{ mr: 1, mb: 1 }} />
            </Box>
            <Box sx={{ flex: "1 1 50%", minWidth: { xs: "100%", sm: "50%" } }}>
              {primaryCategory && (
                <Chip 
                  label={`Primary: ${primaryCategory.charAt(0).toUpperCase() + primaryCategory.slice(1)}`} 
                  color="secondary" 
                  sx={{ mr: 1, mb: 1 }}
                />
              )}
              {isFavoredAbility && (
                <Chip 
                  label="Favored Ability" 
                  color="warning"
                  icon={<FaStar />} 
                  sx={{ mr: 1, mb: 1 }}
                />
              )}
            </Box>
          </Box>
        </Box>
      </Box>
    );
  };

  return (
    <>
      <Modal open={open} onClose={onClose}>
        <Box sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '80%',
          maxWidth: 'md',
          maxHeight: '90vh',
          bgcolor: 'background.paper',
          boxShadow: 24,
          borderRadius: 1,
          display: 'flex',
          flexDirection: 'column'
        }}>
          {/* Header */}
          <Box sx={{ p: 3, borderBottom: 1, borderColor: 'divider' }}>
            <Typography variant="h6">
              {isEditing ? 'Edit Ability' : 'Create New Ability'}
            </Typography>
          </Box>
          
          {/* Scrollable content */}
          <Box sx={{ 
            flex: '1 1 auto', 
            overflow: 'auto',
            p: 3
          }}>
            {renderTabs()}
          </Box>
          
          {/* Footer */}
          <Box sx={{ 
            p: 3, 
            borderTop: 1, 
            borderColor: 'divider',
            display: 'flex', 
            justifyContent: 'flex-end', 
            gap: 2
          }}>
            <Button onClick={onClose} color="inherit">
              Cancel
            </Button>
            <Button 
              onClick={handleSave} 
              variant="contained" 
              color="primary"
              disabled={!name || selectedComponentIds.length === 0}
            >
              {isEditing ? 'Update' : 'Create'} Ability
            </Button>
          </Box>
        </Box>
      </Modal>

      {/* Confirmation dialog for changing favored ability */}
      <Dialog
        open={showFavoredDialog}
        onClose={cancelFavoredChange}
        aria-labelledby="favored-dialog-title"
        aria-describedby="favored-dialog-description"
      >
        <DialogTitle id="favored-dialog-title">
          Remove Favored Ability Status
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="favored-dialog-description">
            Are you sure you want to remove the favored ability status from {oldFavoredAbility}? 
            You can only have one favored ability at a time.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={cancelFavoredChange} color="primary">
            Cancel
          </Button>
          <Button onClick={confirmFavoredChange} color="primary" autoFocus>
            Confirm
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default AbilityModal; 