import React, { useState, useEffect } from 'react';
import { Box, Typography, Paper } from '@mui/material';
import { SpecialCombatAbility } from '../../../types/SpecialCombatAbility';
import AbilityCard from './AbilityCard';

interface AbilityListProps {
  abilities: SpecialCombatAbility[];
  availableActions: number;
  characterStamina: number;
  characterLevel: number;
  onEditAbility: (ability: SpecialCombatAbility) => void;
  onDeleteAbility: (abilityId: string) => void;
  onUseAbility: (abilityId: string) => void;
  onReorderAbilities: (sourceIndex: number, destinationIndex: number) => void;
  stoneModifier?: number;
  hasChannelingStone?: boolean;
}

const AbilityList: React.FC<AbilityListProps> = ({
  abilities,
  availableActions,
  characterStamina,
  characterLevel,
  onEditAbility,
  onDeleteAbility,
  onUseAbility,
  onReorderAbilities,
  stoneModifier = 0,
  hasChannelingStone = false
}) => {
  // State for expanded abilities
  const [expandedAbilities, setExpandedAbilities] = useState<Record<string, boolean>>({});
  // State for drag and drop
  const [draggedAbility, setDraggedAbility] = useState<number | null>(null);
  const [dragOverAbility, setDragOverAbility] = useState<number | null>(null);
  
  // Initialize expanded state based on the abilities
  useEffect(() => {
    const initialExpandedState: Record<string, boolean> = {};
    abilities.forEach(ability => {
      initialExpandedState[ability.id] = initialExpandedState[ability.id] || false;
    });
    setExpandedAbilities(initialExpandedState);
  }, [abilities]);
  
  // Toggle ability expansion
  const handleToggleExpand = (abilityId: string) => {
    setExpandedAbilities(prev => ({
      ...prev,
      [abilityId]: !prev[abilityId]
    }));
  };
  
  // Handlers for drag and drop functionality
  const handleDragStart = (index: number) => {
    setDraggedAbility(index);
  };
  
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>, index: number) => {
    e.preventDefault();
    if (draggedAbility === null || draggedAbility === index) return;
    setDragOverAbility(index);
  };
  
  const handleDragEnd = () => {
    setDraggedAbility(null);
    setDragOverAbility(null);
  };
  
  const handleDrop = (e: React.DragEvent<HTMLDivElement>, index: number) => {
    e.preventDefault();
    if (draggedAbility === null || draggedAbility === index) return;
    
    // Reorder the abilities
    onReorderAbilities(draggedAbility, index);
    
    // Reset drag state
    setDraggedAbility(null);
    setDragOverAbility(null);
  };
  
  // Handler for keyboard navigation for accessibility
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>, index: number) => {
    if (e.key === 'ArrowUp' && index > 0) {
      e.preventDefault();
      onReorderAbilities(index, index - 1);
    } else if (e.key === 'ArrowDown' && index < abilities.length - 1) {
      e.preventDefault();
      onReorderAbilities(index, index + 1);
    }
  };
  
  if (abilities.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 1 }}>
        <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
          No special abilities added yet. Click "Add Ability" to create one.
        </Typography>
      </Box>
    );
  }
  
  return (
    <Box>
      {abilities.map((ability, index) => (
        <Paper
          key={ability.id}
          variant="outlined"
          sx={{
            mb: 1,
            borderRadius: 1,
            overflow: 'hidden'
          }}
        >
          <AbilityCard
            ability={ability}
            index={index}
            isExpanded={expandedAbilities[ability.id] || false}
            availableActions={availableActions}
            characterStamina={characterStamina}
            characterLevel={characterLevel}
            isDragging={draggedAbility === index}
            isDragOver={dragOverAbility === index}
            totalAbilities={abilities.length}
            onToggleExpand={() => handleToggleExpand(ability.id)}
            onEdit={() => onEditAbility(ability)}
            onDelete={() => onDeleteAbility(ability.id)}
            onUse={() => onUseAbility(ability.id)}
            onDragStart={() => handleDragStart(index)}
            onDragOver={(e: React.DragEvent<HTMLDivElement>) => handleDragOver(e, index)}
            onDragEnd={handleDragEnd}
            onDrop={(e: React.DragEvent<HTMLDivElement>) => handleDrop(e, index)}
            onKeyDown={(e: React.KeyboardEvent<HTMLDivElement>) => handleKeyDown(e, index)}
            onMoveUp={index > 0 ? () => onReorderAbilities(index, index - 1) : undefined}
            onMoveDown={index < abilities.length - 1 ? () => onReorderAbilities(index, index + 1) : undefined}
            stoneModifier={stoneModifier}
            hasChannelingStone={hasChannelingStone}
          />
        </Paper>
      ))}
    </Box>
  );
};

export default AbilityList; 