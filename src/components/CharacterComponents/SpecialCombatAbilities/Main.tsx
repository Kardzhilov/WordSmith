import React, { useState } from 'react';
import { Box, Typography, Button, Accordion, AccordionSummary, AccordionDetails } from '@mui/material';
import { FaExpandAlt } from 'react-icons/fa';
import { Character } from '../../../types/Character';
import AbilityList from './AbilityList';
import AbilityModal from './AbilityModal';
import { SpecialCombatAbility } from '../../../types/SpecialCombatAbility';
import { calculateMaxSpecialAbilities, createEmptyAbility } from './utils/abilityUtils';

interface CharacterSpecialCombatAbilitiesProps {
  character: Character;
  setCharacter: React.Dispatch<React.SetStateAction<Character>>;
  actions: number;
  spentActions: number;
  setSpentActions: React.Dispatch<React.SetStateAction<number>>;
}

const CharacterSpecialCombatAbilities: React.FC<CharacterSpecialCombatAbilitiesProps> = ({ 
  character, 
  setCharacter,
  actions,
  spentActions,
  setSpentActions
}) => {
  // Component state
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [currentAbility, setCurrentAbility] = useState<Partial<SpecialCombatAbility> | null>(null);
  
  // Calculate maximum special abilities based on level and any modifiers
  const maxSpecialAbilities = calculateMaxSpecialAbilities(character);
  
  // Create a new ability
  const createAbility = () => {
    setModalOpen(true);
    setIsEditing(false);
    setCurrentAbility(createEmptyAbility());
  };
  
  // Edit an existing ability
  const editAbility = (ability: SpecialCombatAbility) => {
    setModalOpen(true);
    setIsEditing(true);
    setCurrentAbility(ability);
  };
  
  // Save an ability (new or edited)
  const saveAbility = (ability: SpecialCombatAbility) => {
    const abilities = character.specialCombatAbilities || [];
    
    if (isEditing) {
      // Update existing ability
      const updatedAbilities = abilities.map(a => 
        a.id === ability.id ? ability : a
      );
      
      setCharacter({
        ...character,
        specialCombatAbilities: updatedAbilities
      });
    } else {
      // Add new ability
      setCharacter({
        ...character,
        specialCombatAbilities: [...abilities, ability]
      });
    }
    
    setModalOpen(false);
  };
  
  // Delete an ability
  const deleteAbility = (abilityId: string) => {
    const abilities = character.specialCombatAbilities || [];
    const updatedAbilities = abilities.filter(a => a.id !== abilityId);
    
    setCharacter({
      ...character,
      specialCombatAbilities: updatedAbilities
    });
  };
  
  // Handle using an ability
  const useAbility = (abilityId: string) => {
    if (spentActions >= actions) return; // No actions left
    
    const abilities = character.specialCombatAbilities || [];
    const ability = abilities.find(a => a.id === abilityId);
    
    if (!ability) return;
    
    // Deduct stamina cost
    setCharacter({
      ...character,
      currentStamina: Math.max(0, character.currentStamina - ability.totalCost)
    });
    
    // Reduce available actions
    setSpentActions(prev => prev + 1);
  };
  
  // Handle reordering abilities
  const reorderAbilities = (sourceIndex: number, destinationIndex: number) => {
    const abilities = [...(character.specialCombatAbilities || [])];
    const [removed] = abilities.splice(sourceIndex, 1);
    abilities.splice(destinationIndex, 0, removed);
    
    setCharacter({
      ...character,
      specialCombatAbilities: abilities
    });
  };
  
  // Get total number of abilities
  const abilitiesCount = character.specialCombatAbilities?.length || 0;
  
  // Calculate available actions
  const availableActions = actions - spentActions;
  
  return (
    <Accordion>
      <AccordionSummary expandIcon={<FaExpandAlt />}>
        <Typography variant="h5">Special Combat Abilities</Typography>
      </AccordionSummary>
      <AccordionDetails>
        <Box sx={{ mb: 2 }}>
          <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
            <Button
              variant="contained"
              size="small"
              onClick={createAbility}
              disabled={abilitiesCount >= maxSpecialAbilities}
              sx={{ 
                textTransform: 'uppercase',
                fontSize: '0.75rem',
                fontWeight: 'bold',
                backgroundColor: 'primary.main'
              }}
            >
              Add Ability ({abilitiesCount}/{maxSpecialAbilities})
            </Button>
          </Box>
          
          <AbilityList
            abilities={character.specialCombatAbilities || []}
            availableActions={availableActions}
            characterStamina={character.currentStamina}
            characterLevel={character.level}
            onEditAbility={editAbility}
            onDeleteAbility={deleteAbility}
            onUseAbility={useAbility}
            onReorderAbilities={reorderAbilities}
          />
        </Box>
      </AccordionDetails>
      
      {/* Modal for creating/editing abilities */}
      <AbilityModal
        open={modalOpen}
        ability={currentAbility}
        onClose={() => setModalOpen(false)}
        onSave={saveAbility}
        isEditing={isEditing}
        characterWords={character.words || []}
      />
    </Accordion>
  );
};

export default CharacterSpecialCombatAbilities; 