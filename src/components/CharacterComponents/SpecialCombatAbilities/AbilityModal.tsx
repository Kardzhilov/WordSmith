import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Grid,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Box,
  Divider,
  FormHelperText,
  Slider,
  OutlinedInput,
  Checkbox,
  ListItemText,
  SelectChangeEvent,
  Tabs,
  Tab,
  FormControlLabel,
  List,
  ListItem,
  Paper
} from '@mui/material';
import { SpecialCombatAbility } from '../../../types/SpecialCombatAbility';
import { getAllAbilityComponents, calculateAbilityTotalCost, formatComponent } from './utils/abilityUtils';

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
  
  // Tab state
  const [currentTab, setCurrentTab] = useState<number>(0);
  
  // Initialize form data when modal opens
  useEffect(() => {
    if (ability) {
      setName(ability.name || '');
      setDescription(ability.description || '');
      setSelectedWords((ability as any).selectedWords || []);
      setSelectedComponentIds((ability as any).componentIds || []);
    }
  }, [ability]);
  
  // Handle tab change
  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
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
  const handleComponentSelection = (componentId: string) => {
    setSelectedComponentIds(prev => {
      // Check if this component is already selected
      if (prev.includes(componentId)) {
        return prev.filter(id => id !== componentId);
      } else {
        return [...prev, componentId];
      }
    });
  };
  
  // Get all components
  const allComponents = getAllAbilityComponents();
  
  // Calculate total cost
  const totalCost = calculateAbilityTotalCost(selectedComponentIds);
  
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
      selectedWords
    };
    
    onSave(updatedAbility);
    
    // Reset form
    setName('');
    setDescription('');
    setSelectedWords([]);
    setSelectedComponentIds([]);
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
  
  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        {isEditing ? 'Edit Ability' : 'Create New Ability'}
      </DialogTitle>
      
      <DialogContent dividers>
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
                                onChange={() => handleComponentSelection(component.id)}
                              />
                            }
                            label={
                              <Box>
                                <Typography variant="body2" sx={{ fontWeight: selectedComponentIds.includes(component.id) ? 'bold' : 'normal' }}>
                                  {component.name} (Cost: {component.cost})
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
                                onChange={() => handleComponentSelection(component.id)}
                              />
                            }
                            label={
                              <Box>
                                <Typography variant="body2" sx={{ fontWeight: selectedComponentIds.includes(component.id) ? 'bold' : 'normal' }}>
                                  {component.name} (Cost: {component.cost})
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
                                onChange={() => handleComponentSelection(component.id)}
                              />
                            }
                            label={
                              <Box>
                                <Typography variant="body2" sx={{ fontWeight: selectedComponentIds.includes(component.id) ? 'bold' : 'normal' }}>
                                  {component.name} (Cost: {component.cost})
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
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            <Chip label={`Words: ${selectedWords.length}`} />
            <Chip label={`Components: ${selectedComponentIds.length}`} />
            <Chip label={`Total Cost: ${totalCost}`} color="primary" />
          </Box>
        </Box>
      </DialogContent>
      
      <DialogActions>
        <Button onClick={onClose} color="inherit">Cancel</Button>
        <Button 
          onClick={handleSave} 
          variant="contained" 
          disabled={!name.trim() || selectedWords.length === 0 || selectedComponentIds.length === 0}
        >
          {isEditing ? 'Update' : 'Create'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AbilityModal; 