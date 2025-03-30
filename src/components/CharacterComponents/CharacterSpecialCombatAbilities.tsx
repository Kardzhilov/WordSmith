import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Paper, 
  Typography, 
  Button, 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions,
  TextField,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  FormControl,
  FormGroup,
  FormControlLabel,
  Checkbox,
  Grid,
  Divider,
  Chip,
  Radio,
  RadioGroup,
  List,
  ListItem,
  ListItemText
} from '@mui/material';
import { Character } from '../../types/Character';
import { SpecialCombatAbility, AbilityOptionType } from '../../types/SpecialCombatAbility';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { v4 as uuidv4 } from 'uuid';
import { allAbilityCategories, calculateSuccessChance } from '../../data/combat/specialAbility';

interface CharacterSpecialCombatAbilitiesProps {
  character: Character;
  setCharacter: React.Dispatch<React.SetStateAction<Character>>;
}

interface GroupedOptions {
  [subType: string]: {
    [id: string]: any;
  };
}

// Define which subtypes are exclusive (only one option can be selected)
const exclusiveSubtypes: Record<string, string[]> = {
  damage: ['dice', 'multiplier', 'aoe', 'range'],
  effect: ['target', 'duration'],
  movement: ['movement_type', 'range', 'target']
};

// Check if a subtype is exclusive
const isExclusiveSubtype = (categoryId: string, subType: string): boolean => {
  return exclusiveSubtypes[categoryId]?.includes(subType) || false;
};

const CharacterSpecialCombatAbilities = ({ character, setCharacter }: CharacterSpecialCombatAbilitiesProps) => {
  const [expanded, setExpanded] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentAbility, setCurrentAbility] = useState<Partial<SpecialCombatAbility>>({
    name: '',
    description: '',
    optionIds: [],
    totalCost: 0
  });
  const [selectedOptions, setSelectedOptions] = useState<Record<string, boolean>>({});
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  // Get all the ability categories
  const categories = allAbilityCategories;

  // Group options by subType for each category
  const getGroupedOptions = (categoryId: string): GroupedOptions => {
    const category = categories.find(cat => cat.id === categoryId);
    if (!category) return {};

    const grouped: GroupedOptions = {};

    // Convert options object to entries and then process
    Object.entries(category.options).forEach(([id, option]) => {
      if (!grouped[option.subType]) {
        grouped[option.subType] = {};
      }
      grouped[option.subType][id] = { ...option, id };
    });

    return grouped;
  };

  // Find option details by ID
  const findOptionById = (optionId: string): any => {
    for (const category of categories) {
      if (optionId in category.options) {
        return {
          ...category.options[optionId],
          id: optionId,
          categoryId: category.id
        };
      }
    }
    return null;
  };

  // Calculate the maximum number of special abilities allowed
  const maxAbilities = character.level + (character.modifiers?.numSpecialAbilities || 0);
  
  // Get the current number of special abilities
  const currentAbilities = character.specialCombatAbilities?.length || 0;

  const handleCreateAbility = () => {
    setIsEditing(false);
    setCurrentAbility({
      name: '',
      description: '',
      optionIds: [],
      totalCost: 0
    });
    setSelectedOptions({});
    setExpandedCategory(null);
    setModalOpen(true);
  };

  const handleEditAbility = (ability: SpecialCombatAbility) => {
    setIsEditing(true);
    setCurrentAbility({...ability});
    
    // Set up selected options based on the ability's optionIds
    const selected: Record<string, boolean> = {};
    ability.optionIds.forEach(id => {
      selected[id] = true;
    });
    setSelectedOptions(selected);
    
    setExpandedCategory(null);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
  };

  const handleSaveAbility = () => {
    if (!currentAbility.name || currentAbility.optionIds?.length === 0) {
      return; // Don't save if name is empty or no options selected
    }

    let updatedAbilities: SpecialCombatAbility[];
    
    // Log debug info for success modifier calculation
    console.log(`To Hit calculation: (${character.level} - ${currentAbility.totalCost || 0}) * 3 = ${(character.level - (currentAbility.totalCost || 0)) * 3}`);
    
    const successChance = calculateSuccessChance(currentAbility.totalCost || 0, character.level);

    if (isEditing && currentAbility.id) {
      // Update existing ability
      updatedAbilities = (character.specialCombatAbilities || []).map(ability => 
        ability.id === currentAbility.id 
          ? {
              ...ability,
              name: currentAbility.name || '',
              description: currentAbility.description || '',
              optionIds: currentAbility.optionIds || [],
              totalCost: currentAbility.totalCost || 0,
              successChance: successChance
            }
          : ability
      );
    } else {
      // Create new ability
      const newAbility: SpecialCombatAbility = {
        id: uuidv4(),
        name: currentAbility.name || '',
        description: currentAbility.description || '',
        characterId: character.id || '',
        optionIds: currentAbility.optionIds || [],
        totalCost: currentAbility.totalCost || 0,
        successChance: successChance
      };

      updatedAbilities = [...(character.specialCombatAbilities || []), newAbility];
    }
    
    setCharacter({
      ...character,
      specialCombatAbilities: updatedAbilities
    });

    setModalOpen(false);
  };

  // Format To Hit modifier
  const formatToHit = (value: number): string => {
    return value >= 0 ? `+${value}` : `${value}`;
  };

  // Handle option selection
  const handleOptionSelect = (optionId: string, selected: boolean, option: any, categoryId: string) => {
    let newSelectedOptions = { ...selectedOptions };
    let updatedOptionIds = [...(currentAbility.optionIds || [])];
    let updatedTotalCost = currentAbility.totalCost || 0;

    // Check if this is an exclusive subtype
    const isExclusive = isExclusiveSubtype(categoryId, option.subType);

    if (selected) {
      // If exclusive, deselect any other options from the same subtype
      if (isExclusive) {
        // Find all options from the same category and subtype that are currently selected
        const sameCategoryOptions = getGroupedOptions(categoryId)[option.subType];
        
        Object.entries(sameCategoryOptions).forEach(([id, opt]) => {
          if (id !== optionId && selectedOptions[id]) {
            // Deselect this option
            newSelectedOptions[id] = false;
            updatedOptionIds = updatedOptionIds.filter(oid => oid !== id);
            updatedTotalCost -= opt.cost;
          }
        });
      }

      // Add the new option
      newSelectedOptions[optionId] = true;
      updatedOptionIds.push(optionId);
      updatedTotalCost += option.cost;
    } else {
      // Remove the option
      newSelectedOptions[optionId] = false;
      updatedOptionIds = updatedOptionIds.filter(id => id !== optionId);
      updatedTotalCost -= option.cost;

      // If it's an exclusive option and it's the last selected option of this subtype, 
      // select the 0 cost option
      if (isExclusive) {
        const sameCategoryOptions = getGroupedOptions(categoryId)[option.subType];
        const hasAnySelected = Object.entries(sameCategoryOptions).some(
          ([id]) => id !== optionId && newSelectedOptions[id]
        );

        if (!hasAnySelected) {
          const zeroCostOption = Object.entries(sameCategoryOptions).find(
            ([, opt]) => opt.cost === 0
          );

          if (zeroCostOption) {
            const [id, opt] = zeroCostOption;
            newSelectedOptions[id] = true;
            updatedOptionIds.push(id);
            updatedTotalCost += opt.cost;
          }
        }
      }
    }

    // Update state
    setSelectedOptions(newSelectedOptions);
    setCurrentAbility({
      ...currentAbility,
      optionIds: updatedOptionIds,
      totalCost: updatedTotalCost
    });
  };

  // Handle category expansion
  const handleCategoryExpand = (categoryId: string) => {
    setExpandedCategory(expandedCategory === categoryId ? null : categoryId);
  };

  // When no option is selected for a subType, automatically select the 0 cost option
  useEffect(() => {
    if (!modalOpen) return;

    categories.forEach(category => {
      const groupedOptions = getGroupedOptions(category.id);
      
      Object.entries(groupedOptions).forEach(([subType, options]) => {
        // Check if any option for this subType is selected
        const hasSelectedOption = Object.entries(options).some(
          ([id]) => selectedOptions[id]
        );

        // If no option is selected for this subType, select the 0 cost option
        if (!hasSelectedOption) {
          const zeroCostOption = Object.entries(options).find(
            ([, option]) => option.cost === 0
          );

          if (zeroCostOption) {
            const [id, option] = zeroCostOption;
            handleOptionSelect(id, true, option, category.id);
          }
        }
      });
    });
  }, [modalOpen, expandedCategory]);

  const deleteAbility = (abilityId: string) => {
    const updatedAbilities = (character.specialCombatAbilities || []).filter(
      ability => ability.id !== abilityId
    );
    
    setCharacter({
      ...character,
      specialCombatAbilities: updatedAbilities
    });
  };

  // Render control for option selection (radio for exclusive, checkbox for non-exclusive)
  const renderOptionControl = (
    id: string, 
    option: any, 
    categoryId: string, 
    subType: string
  ) => {
    const isExclusive = isExclusiveSubtype(categoryId, subType);
    
    // Common props for both control types
    const labelContent = (
      <Box>
        <Typography variant="body2">{option.name}</Typography>
        <Typography variant="caption" color="text.secondary">
          {option.description}
        </Typography>
        <Typography variant="caption" color="primary.main" display="block">
          Cost: {option.cost}
        </Typography>
      </Box>
    );

    const controlStyle = { 
      border: '1px solid',
      borderColor: 'divider',
      borderRadius: 1,
      p: 1,
      mb: 1,
      width: '100%'
    };

    if (isExclusive) {
      return (
        <FormControlLabel
          control={
            <Radio 
              checked={!!selectedOptions[id]}
              onChange={(e) => handleOptionSelect(id, e.target.checked, option, categoryId)}
            />
          }
          label={labelContent}
          sx={controlStyle}
        />
      );
    } else {
      return (
        <FormControlLabel
          control={
            <Checkbox
              checked={!!selectedOptions[id]}
              onChange={(e) => handleOptionSelect(id, e.target.checked, option, categoryId)}
            />
          }
          label={labelContent}
          sx={controlStyle}
        />
      );
    }
  };

  // Group options by category for display
  const groupOptionsByCategory = (optionIds: string[]): Record<string, any[]> => {
    const grouped: Record<string, any[]> = {};
    
    optionIds.forEach(optionId => {
      const option = findOptionById(optionId);
      if (option) {
        if (!grouped[option.categoryId]) {
          grouped[option.categoryId] = [];
        }
        grouped[option.categoryId].push(option);
      }
    });
    
    return grouped;
  };

  return (
    <Paper elevation={2} sx={{ p: 1, mb: 1 }}>
      <Box 
        onClick={() => setExpanded(!expanded)} 
        sx={{ 
          display: 'flex', 
          justifyContent: 'space-between',
          alignItems: 'center',
          cursor: 'pointer' 
        }}
      >
        <Typography variant="h6">Special Combat Abilities</Typography>
        {expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
      </Box>
      
      {expanded && (
        <Box sx={{ mt: 2 }}>
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            mb: 2
          }}>
            <Typography variant="body1">
              {currentAbilities} / {maxAbilities} Abilities
            </Typography>
            
            <Button 
              variant="contained" 
              color="primary"
              disabled={currentAbilities >= maxAbilities}
              onClick={handleCreateAbility}
            >
              Create Combat Ability
            </Button>
          </Box>
          
          {(character.specialCombatAbilities?.length || 0) > 0 ? (
            <Box>
              {character.specialCombatAbilities?.map((ability, index) => {
                const groupedOptions = groupOptionsByCategory(ability.optionIds);
                
                return (
                  <Paper key={index} elevation={1} sx={{ p: 2, mb: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                      <Typography variant="subtitle1" fontWeight="bold">{ability.name}</Typography>
                      <Box>
                        <Button 
                          size="small"
                          color="primary" 
                          startIcon={<EditIcon />}
                          onClick={() => handleEditAbility(ability)}
                          sx={{ mr: 1 }}
                        >
                          Edit
                        </Button>
                        <Button 
                          size="small" 
                          color="error" 
                          startIcon={<DeleteIcon />}
                          onClick={() => deleteAbility(ability.id)}
                        >
                          Delete
                        </Button>
                      </Box>
                    </Box>
                    <Typography variant="body2" sx={{ mb: 1 }}>{ability.description}</Typography>
                    
                    {/* Display selected options grouped by category */}
                    <Box sx={{ mb: 2 }}>
                      {Object.entries(groupedOptions).map(([categoryId, options], i) => {
                        const category = categories.find(c => c.id === categoryId);
                        return (
                          <Box key={i} sx={{ mb: 1 }}>
                            <Typography variant="body2" fontWeight="bold" color="primary">
                              {category?.name}:
                            </Typography>
                            <List dense disablePadding>
                              {options.map((option, j) => (
                                <ListItem key={j} disableGutters sx={{ py: 0.25 }}>
                                  <ListItemText 
                                    primary={option.name}
                                    secondary={
                                      <Box component="span" sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <Typography variant="caption" component="span">
                                          {option.subType.split('_').map((word: string) => 
                                            word.charAt(0).toUpperCase() + word.slice(1)
                                          ).join(' ')}
                                        </Typography>
                                        <Typography variant="caption" component="span" color="primary">
                                          Cost: {option.cost}
                                        </Typography>
                                      </Box>
                                    }
                                  />
                                </ListItem>
                              ))}
                            </List>
                          </Box>
                        );
                      })}
                    </Box>
                    
                    <Divider sx={{ my: 1 }} />
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Chip 
                        label={`Total Cost: ${ability.totalCost}`} 
                        color="primary" 
                        size="small" 
                        sx={{ mr: 1 }}
                      />
                      <Chip 
                        label={`To Hit: ${formatToHit(ability.successChance)}`} 
                        color="secondary" 
                        size="small" 
                      />
                    </Box>
                  </Paper>
                );
              })}
            </Box>
          ) : (
            <Typography variant="body2" sx={{ mt: 1, textAlign: 'center', fontStyle: 'italic' }}>
              No special combat abilities created yet
            </Typography>
          )}
        </Box>
      )}

      {/* Create/Edit Ability Modal */}
      <Dialog open={modalOpen} onClose={handleCloseModal} maxWidth="md" fullWidth>
        <DialogTitle>{isEditing ? 'Edit Special Combat Ability' : 'Create Special Combat Ability'}</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <TextField
              label="Ability Name"
              value={currentAbility.name || ''}
              onChange={(e) => setCurrentAbility({...currentAbility, name: e.target.value})}
              fullWidth
              required
              margin="normal"
            />
            <TextField
              label="Description"
              value={currentAbility.description || ''}
              onChange={(e) => setCurrentAbility({...currentAbility, description: e.target.value})}
              fullWidth
              multiline
              rows={2}
              margin="normal"
            />

            <Box sx={{ mt: 3, mb: 1 }}>
              <Typography variant="subtitle1">Select Ability Options:</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Total Cost: {currentAbility.totalCost || 0}
              </Typography>
              
              {/* Debug display showing success modifier calculation */}
              <Typography variant="body2" sx={{ mb: 2, color: 'info.main', fontStyle: 'italic' }}>
                To Hit Calculation: ({character.level} - {currentAbility.totalCost || 0}) * 3 = {formatToHit((character.level - (currentAbility.totalCost || 0)) * 3)}
              </Typography>
            </Box>

            {categories.map(category => (
              <Accordion 
                key={category.id}
                expanded={expandedCategory === category.id}
                onChange={() => handleCategoryExpand(category.id)}
                sx={{ mb: 1 }}
              >
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography>{category.name}</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    {category.description}
                  </Typography>
                  
                  {Object.entries(getGroupedOptions(category.id)).map(([subType, options]) => {
                    const isExclusive = isExclusiveSubtype(category.id, subType);
                    
                    return (
                      <Box key={subType} sx={{ mb: 3 }}>
                        <Typography variant="subtitle2" sx={{ mb: 1 }}>
                          {subType.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                          {isExclusive && (
                            <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                              (Select one)
                            </Typography>
                          )}
                        </Typography>
                        <FormControl component="fieldset" sx={{ width: '100%' }}>
                          {isExclusive ? (
                            <RadioGroup>
                              <Grid container spacing={2}>
                                {Object.entries(options).map(([id, option]) => (
                                  <Grid item xs={12} sm={6} md={4} key={id}>
                                    {renderOptionControl(id, option, category.id, subType)}
                                  </Grid>
                                ))}
                              </Grid>
                            </RadioGroup>
                          ) : (
                            <FormGroup>
                              <Grid container spacing={2}>
                                {Object.entries(options).map(([id, option]) => (
                                  <Grid item xs={12} sm={6} md={4} key={id}>
                                    {renderOptionControl(id, option, category.id, subType)}
                                  </Grid>
                                ))}
                              </Grid>
                            </FormGroup>
                          )}
                        </FormControl>
                        <Divider sx={{ mt: 1 }} />
                      </Box>
                    );
                  })}
                </AccordionDetails>
              </Accordion>
            ))}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseModal}>Cancel</Button>
          <Button 
            variant="contained" 
            color="primary" 
            onClick={handleSaveAbility}
            disabled={!currentAbility.name || (currentAbility.optionIds?.length || 0) === 0}
          >
            {isEditing ? 'Update Ability' : 'Save Ability'}
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default CharacterSpecialCombatAbilities; 