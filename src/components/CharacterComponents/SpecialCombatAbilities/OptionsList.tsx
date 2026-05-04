import React, { useState, useEffect } from 'react';
import { Box, Typography, Chip, List, ListItem, ListItemText, Divider } from '@mui/material';
import { getAbilityOptionById } from './utils/abilityUtils';
import { AbilityOptionType } from '../../../types/SpecialCombatAbility';

interface OptionsListProps {
  optionIds: string[];
}

const OptionsList: React.FC<OptionsListProps> = ({ optionIds }) => {
  const [options, setOptions] = useState<AbilityOptionType[]>([]);
  
  useEffect(() => {
    // Fetch all options based on their IDs
    const fetchedOptions = optionIds.map(id => getAbilityOptionById(id)).filter(Boolean) as AbilityOptionType[];
    setOptions(fetchedOptions);
  }, [optionIds]);
  
  if (options.length === 0) {
    return (
      <Box sx={{ my: 1 }}>
        <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', fontSize: '0.85rem' }}>
          No options selected
        </Typography>
      </Box>
    );
  }
  
  return (
    <Box sx={{ my: 1 }}>
      <Typography variant="subtitle2" sx={{ fontSize: '0.85rem', fontWeight: 'medium', mb: 0.5 }}>
        Ability Options:
      </Typography>
      <List dense disablePadding>
        {options.map((option, index) => (
          <React.Fragment key={option.id}>
            {index > 0 && <Divider component="li" sx={{ my: 0.5 }} />}
            <ListItem 
              disableGutters
              sx={{ 
                py: 0.5,
                px: 0,
              }}
            >
              <ListItemText
                primary={
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Typography variant="body2" component="span" sx={{ fontWeight: 'medium', fontSize: '0.85rem' }}>
                      {option.name}
                    </Typography>
                    <Box sx={{ ml: 'auto', display: 'flex', gap: 0.5 }}>
                      {option.cost > 0 && (
                        <Chip 
                          label={`Cost: ${option.cost}`} 
                          size="small" 
                          color="primary" 
                          variant="outlined"
                          sx={{ height: 20, '& .MuiChip-label': { px: 1, fontSize: '0.7rem' } }}
                        />
                      )}
                      {option.toHitModifier !== 0 && (
                        <Chip 
                          label={`To Hit: ${option.toHitModifier > 0 ? '+' : ''}${option.toHitModifier}`} 
                          size="small" 
                          color={option.toHitModifier > 0 ? 'success' : 'error'} 
                          variant="outlined"
                          sx={{ height: 20, '& .MuiChip-label': { px: 1, fontSize: '0.7rem' } }}
                        />
                      )}
                      {option.damageModifier !== 0 && (
                        <Chip 
                          label={`Damage: ${option.damageModifier > 0 ? '+' : ''}${option.damageModifier}`} 
                          size="small" 
                          color={option.damageModifier > 0 ? 'success' : 'error'} 
                          variant="outlined"
                          sx={{ height: 20, '& .MuiChip-label': { px: 1, fontSize: '0.7rem' } }}
                        />
                      )}
                    </Box>
                  </Box>
                }
                secondary={
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                    {option.description}
                  </Typography>
                }
                slotProps={{ secondary: { variant: 'body2' } }}
              />
            </ListItem>
          </React.Fragment>
        ))}
      </List>
    </Box>
  );
};

export default OptionsList; 