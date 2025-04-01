import React, { useState, useEffect } from 'react';
import {
  Button,
  TextField,
  Grid,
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
  Checkbox
} from '@mui/material';
import { SpecialCombatAbility } from '../../../types/SpecialCombatAbility';
import { 
  getAllAbilityComponents, 
  calculateAbilityTotalCost, 
  getCategoriesWithSelectedComponents,
  getComponentsInCategory,
  isComponentExclusive,
  getComponentSubType,
  getZeroCostComponentsForCategory,
  getComponentCategory
} from './utils/abilityUtils';

interface AbilityModalProps {
  open: boolean;
  ability: Partial<SpecialCombatAbility> | null;
  onClose: () => void;
  onSave: (ability: SpecialCombatAbility) => void;
  isEditing: boolean;
  characterWords: string[];
}

const AbilityModal: React.FC<AbilityModalProps> = ({
  open,
  ability,
  onClose,
  onSave,
  isEditing,
  characterWords
}) => {
  // Local state for form fields
  const [name, setName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [selectedComponentIds, setSelectedComponentIds] = useState<string[]>([]);
  
  // New state for primary category selection
  const [primaryCategory, setPrimaryCategory] = useState<'damage' | 'effect' | 'movement' | null>(null);
  
  // Tab state
  const [currentTab, setCurrentTab] = useState<number>(0);
  
  // Initialize form data when modal opens
  useEffect(() => {
    if (ability) {
      setName(ability.name || '');
      setDescription(ability.description || '');
      setSelectedWords((ability as any).selectedWords || []);
      setSelectedComponentIds((ability as any).componentIds || []);
      
      // Determine primary category from existing selections if editing
      if (isEditing && ability.componentIds && ability.componentIds.length > 0) {
        const selectedCategories = getCategoriesWithSelectedComponents(ability.componentIds);
        if (selectedCategories.length > 0) {
          setPrimaryCategory(selectedCategories[0]);
        }
      } else {
        setPrimaryCategory(null);
      }
    }
  }, [ability, isEditing]);
  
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
  };
  
  // Get all components
  const allComponents = getAllAbilityComponents();
  
  // Get selected categories
  const selectedCategories = getCategoriesWithSelectedComponents(selectedComponentIds);
  
  // Calculate total cost
  const totalCost = calculateAbilityTotalCost(selectedComponentIds, primaryCategory, selectedCategories);
  
  // Handle form submission
  const handleSave = () => {
    if (!ability) return;
    
    const updatedAbility: SpecialCombatAbility = {
      id: ability.id || '',
      characterId: ability.characterId || '',
      name,
      description,
      baseCost: 0,
      totalCost,
      successChance: 50, // Default success chance
      optionIds: [],
      componentIds: selectedComponentIds,
      selectedWords,
      ...(primaryCategory && { primaryCategory }) // Only add if not null
    };
    
    onSave(updatedAbility);
    
    // Reset form
    setName('');
    setDescription('');
    setSelectedWords([]);
    setSelectedComponentIds([]);
    setPrimaryCategory(null);
  };

  // Group components by subType for better organization
  const groupComponentsBySubType = (components: any) => {
    const grouped: Record<string, any[]> = {};
    
    Object.entries(components).forEach(([id, component]: [string, any]) => {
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
  
  return (
    <Modal open={open} onClose={onClose}>
      <Box sx={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: '80%',
        maxWidth: 'md',
        bgcolor: 'background.paper',
        boxShadow: 24,
        p: 4,
        borderRadius: 1
      }}>
        <Typography variant="h6" gutterBottom>
          {isEditing ? 'Edit Ability' : 'Create New Ability'}
        </Typography>
        
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 2 }}>
          {/* Basic fields */}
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
          
          {/* Word selection */}
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle1" gutterBottom>
              Select Words (Choose which of your words relate to this ability)
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {characterWords
                .filter(word => word && word.trim() !== '') // Filter out empty words
                .map((word, index) => (
                  <Chip
                    key={`word-${index}-${word}`} // Add index to ensure unique keys
                    label={word}
                    onClick={() => handleWordToggle(word)}
                    color={selectedWords.includes(word) ? 'primary' : 'default'}
                    variant={selectedWords.includes(word) ? 'filled' : 'outlined'}
                    sx={{ mb: 1 }}
                  />
              ))}
            </Box>
          </Box>
          
          <Divider sx={{ my: 2 }} />
          
          {/* Primary category selection */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle1" gutterBottom>
              Select Primary Ability Category
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Choose the main focus of your ability. Components from other categories will cost more.
            </Typography>
            
            <Grid container spacing={2}>
              <Grid item xs={4}>
                <Button
                  fullWidth
                  variant={primaryCategory === 'damage' ? 'contained' : 'outlined'}
                  color={primaryCategory === 'damage' ? 'primary' : 'inherit'}
                  onClick={() => handlePrimaryCategoryChange('damage')}
                  disabled={!selectedCategories.includes('damage')}
                >
                  Damage
                </Button>
              </Grid>
              <Grid item xs={4}>
                <Button
                  fullWidth
                  variant={primaryCategory === 'effect' ? 'contained' : 'outlined'}
                  color={primaryCategory === 'effect' ? 'primary' : 'inherit'}
                  onClick={() => handlePrimaryCategoryChange('effect')}
                  disabled={!selectedCategories.includes('effect')}
                >
                  Effect
                </Button>
              </Grid>
              <Grid item xs={4}>
                <Button
                  fullWidth
                  variant={primaryCategory === 'movement' ? 'contained' : 'outlined'}
                  color={primaryCategory === 'movement' ? 'primary' : 'inherit'}
                  onClick={() => handlePrimaryCategoryChange('movement')}
                  disabled={!selectedCategories.includes('movement')}
                >
                  Movement
                </Button>
              </Grid>
            </Grid>
          </Box>
          
          {/* Component selection tabs */}
          <Typography variant="subtitle1" gutterBottom>
            Select Ability Components (Total Cost: {totalCost})
          </Typography>
          
          <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tabs value={currentTab} onChange={handleTabChange} aria-label="ability component tabs">
              <Tab label="Damage" />
              <Tab label="Effect" />
              <Tab label="Movement" />
            </Tabs>
          </Box>
          
          {/* Damage Components */}
          {currentTab === 0 && (
            <Box sx={{ mt: 2 }}>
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
                                onChange={() => handleComponentSelection(component.id, 'damage')}
                              />
                            }
                            label={
                              <Box>
                                <Typography variant="body2" sx={{ fontWeight: selectedComponentIds.includes(component.id) ? 'bold' : 'normal' }}>
                                  {component.name} (Cost: {getComponentCost(component.id, 'damage')})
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
          
          {/* Effect Components */}
          {currentTab === 1 && (
            <Box sx={{ mt: 2 }}>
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
          
          {/* Movement Components */}
          {currentTab === 2 && (
            <Box sx={{ mt: 2 }}>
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
        
        {/* Summary panel */}
        <Box sx={{ 
          backgroundColor: theme => 
            theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)', 
          p: 2, 
          borderRadius: 1 
        }}>
          <Typography variant="subtitle1" gutterBottom>Ability Summary</Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                <Chip label={`Words: ${selectedWords.length}`} />
                <Chip label={`Components: ${selectedComponentIds.length}`} />
                <Chip label={`Total Cost: ${totalCost}`} color="primary" />
              </Box>
            </Grid>
            <Grid item xs={12} md={6}>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {primaryCategory && (
                  <Chip 
                    label={`Primary: ${primaryCategory.charAt(0).toUpperCase() + primaryCategory.slice(1)}`} 
                    color="secondary" 
                  />
                )}
                {selectedCategories.length > 1 && (
                  <Chip 
                    label={`Using ${selectedCategories.length} categories`} 
                    color="info" 
                  />
                )}
              </Box>
            </Grid>
          </Grid>
        </Box>
        
        <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
          <Button onClick={onClose} color="inherit">Cancel</Button>
          <Button 
            onClick={handleSave} 
            variant="contained" 
            disabled={!name.trim() || selectedWords.length === 0 || selectedComponentIds.length === 0}
          >
            {isEditing ? 'Update' : 'Create'}
          </Button>
        </Box>
      </Box>
    </Modal>
  );
};

export default AbilityModal; 