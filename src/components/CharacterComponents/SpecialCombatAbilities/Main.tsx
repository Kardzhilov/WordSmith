import React, { useState } from 'react';
import { Box, Typography, Button, Accordion, AccordionSummary, AccordionDetails, Alert, Tooltip } from '@mui/material';
import { FaExpandAlt, FaInfoCircle, FaGem } from 'react-icons/fa';
import { Character } from '../../../types/Character';
import AbilityList from './AbilityList';
import AbilityModal from './AbilityModal';
import { SpecialCombatAbility } from '../../../types/SpecialCombatAbility';
import { calculateMaxSpecialAbilities, createEmptyAbility } from './utils/abilityUtils';
import channelingStones from '../../../data/channelingStones.json';
import { getStoneColorEmoji } from '../../../utils/colorUtils';
import { StoneColorCircle } from '../../common/StoneColorCircle';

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
  
  // Check if the character has a channeling stone
  const hasChannelingStone = character.channelingStone && character.channelingStone !== 'None';

  // Get the channeling stone's modifier
  const getStoneModifier = () => {
    if (!hasChannelingStone) return 0;
    const stone = channelingStones.stones.find(s => s.color === character.channelingStone);
    return stone ? stone.modifier : 0;
  };

  // Apply the channeling stone modifier to the stamina cost
  const applyStoneModifier = (cost: number) => {
    if (!hasChannelingStone) return cost;
    
    const stone = channelingStones.stones.find(s => s.color === character.channelingStone);
    if (!stone) return cost;
    
    // Black stone reduces cost by half
    if (stone.color === 'Black') {
      return Math.ceil(cost / 2);
    }
    
    // Other stones reduce cost by their modifier
    return Math.max(1, cost - stone.modifier);
  };
  
  // Calculate maximum special abilities based on level and any modifiers
  const maxSpecialAbilities = calculateMaxSpecialAbilities(character);
  
  // Create a new ability
  const createAbility = () => {
    if (!hasChannelingStone) return;
    setModalOpen(true);
    setIsEditing(false);
    setCurrentAbility(createEmptyAbility());
  };
  
  // Edit an existing ability
  const editAbility = (ability: SpecialCombatAbility) => {
    if (!hasChannelingStone) return;
    setModalOpen(true);
    setIsEditing(true);
    setCurrentAbility(ability);
  };
  
  // Save an ability (new or edited)
  const saveAbility = (ability: SpecialCombatAbility) => {
    if (!hasChannelingStone) return;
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
    if (!hasChannelingStone) return;
    const abilities = character.specialCombatAbilities || [];
    const updatedAbilities = abilities.filter(a => a.id !== abilityId);
    
    setCharacter({
      ...character,
      specialCombatAbilities: updatedAbilities
    });
  };
  
  // Handle using an ability
  const useAbility = (abilityId: string) => {
    if (!hasChannelingStone) return;
    if (spentActions >= actions) return; // No actions left
    
    const abilities = character.specialCombatAbilities || [];
    const ability = abilities.find(a => a.id === abilityId);
    
    if (!ability) return;
    
    // Calculate modified cost with channeling stone
    const modifiedCost = applyStoneModifier(ability.totalCost);
    
    // Deduct stamina cost
    setCharacter({
      ...character,
      currentStamina: Math.max(0, character.currentStamina - modifiedCost)
    });
    
    // Reduce available actions
    setSpentActions(prev => prev + 1);
  };
  
  // Handle reordering abilities
  const reorderAbilities = (sourceIndex: number, destinationIndex: number) => {
    if (!hasChannelingStone) return;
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
    <Accordion disabled={!hasChannelingStone}>
      <AccordionSummary expandIcon={<FaExpandAlt />}>
        <Typography variant="h5" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {character.channelingStone && character.channelingStone !== 'None' ? (
            <StoneColorCircle color={character.channelingStone} size={20} />
          ) : (
            <FaGem />
          )}
          Special Combat Abilities
          {!hasChannelingStone && (
            <Tooltip title="A channeling stone is required to use special combat abilities. Select one in the Inventory tab.">
              <Box component="span" sx={{ display: 'inline-flex', ml: 1 }}>
                <FaInfoCircle />
              </Box>
            </Tooltip>
          )}
        </Typography>
      </AccordionSummary>
      <AccordionDetails>
        {!hasChannelingStone ? (
          <Alert severity="info" sx={{ mb: 2 }}>
            You need a channeling stone to create and use special combat abilities. Visit the Inventory tab to select one.
          </Alert>
        ) : (
          <>
            <Box sx={{ mb: 2 }}>
              {character.channelingStone && (
                <Typography variant="body2" sx={{ mb: 2, fontStyle: 'italic' }}>
                  Your {character.channelingStone} channeling stone reduces ability stamina costs by {character.channelingStone === 'Black' ? '50%' : `${getStoneModifier()} points`}.
                </Typography>
              )}
              <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                <Button
                  variant="contained"
                  size="small"
                  onClick={createAbility}
                  disabled={abilitiesCount >= maxSpecialAbilities || !hasChannelingStone}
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
                stoneModifier={getStoneModifier()}
                hasChannelingStone={hasChannelingStone}
              />
            </Box>
          </>
        )}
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