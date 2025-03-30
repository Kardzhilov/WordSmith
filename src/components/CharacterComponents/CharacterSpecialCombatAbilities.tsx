import React, { useState } from 'react';
import { Box, Paper, Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import { Character } from '../../types/Character';
import { SpecialCombatAbility } from '../../types/SpecialCombatAbility';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';

interface CharacterSpecialCombatAbilitiesProps {
  character: Character;
  setCharacter: React.Dispatch<React.SetStateAction<Character>>;
}

const CharacterSpecialCombatAbilities = ({ character, setCharacter }: CharacterSpecialCombatAbilitiesProps) => {
  const [expanded, setExpanded] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  // Calculate the maximum number of special abilities allowed
  const maxAbilities = character.level + (character.modifiers?.numSpecialAbilities || 0);
  
  // Get the current number of special abilities
  const currentAbilities = character.specialCombatAbilities?.length || 0;

  const handleCreateAbility = () => {
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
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
              {character.specialCombatAbilities?.map((ability, index) => (
                <Paper key={index} elevation={1} sx={{ p: 1, mb: 1 }}>
                  <Typography variant="subtitle1">{ability.name}</Typography>
                  <Typography variant="body2">{ability.description}</Typography>
                  <Typography variant="body2">Success Chance: {ability.successChance}%</Typography>
                </Paper>
              ))}
            </Box>
          ) : (
            <Typography variant="body2" sx={{ mt: 1, textAlign: 'center', fontStyle: 'italic' }}>
              No special combat abilities created yet
            </Typography>
          )}
        </Box>
      )}

      {/* Create Ability Modal */}
      <Dialog open={modalOpen} onClose={handleCloseModal} maxWidth="md" fullWidth>
        <DialogTitle>Create Special Combat Ability</DialogTitle>
        <DialogContent>
          {/* We'll implement the ability creation form later */}
          <Typography variant="body1">Ability creation form will be implemented here.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseModal}>Cancel</Button>
          <Button variant="contained" color="primary" onClick={handleCloseModal}>
            Save Ability
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default CharacterSpecialCombatAbilities; 