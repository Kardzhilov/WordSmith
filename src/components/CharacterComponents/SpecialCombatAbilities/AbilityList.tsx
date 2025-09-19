import React, { useState, useEffect } from 'react';
import { Box, Typography, Paper, List, ListItem } from '@mui/material';
import { SpecialCombatAbility } from '../../../types/SpecialCombatAbility';
import AbilityCard from './AbilityCard';

interface AbilityListProps {
  abilities: SpecialCombatAbility[];
  availableActions: number;
  characterStamina: number;
  characterLevel: number;
  onEditAbility: (ability: SpecialCombatAbility) => void;
  onDeleteAbility: (ability: SpecialCombatAbility) => void;
  onUseAbility: (ability: SpecialCombatAbility) => void;
  onReorderAbilities?: (fromIndex: number, toIndex: number) => void;
  stoneModifier?: number;
  hasChannelingStone?: boolean;
  hasFavoredAbilityFeature?: boolean;
  onSetFavoredAbility?: (abilityId: string, isFavored: boolean) => void;
  onUpdateFavoredRange?: (abilityId: string, range: string) => void;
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
  hasChannelingStone = false,
  hasFavoredAbilityFeature,
  onSetFavoredAbility,
  onUpdateFavoredRange
}) => {
  // State for expanded abilities
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  // State for drag and drop
  const [draggedAbility, setDraggedAbility] = useState<number | null>(null);
  const [dragOverAbility, setDragOverAbility] = useState<number | null>(null);
  
  // State for tracking if drag is active (to lock page scrolling)
  const [isDragging, setIsDragging] = useState(false);
  
  // Touch drag state for mobile
  const [touchStartY, setTouchStartY] = useState<number | null>(null);
  const [touchCurrentY, setTouchCurrentY] = useState<number | null>(null);

  // Effect to lock/unlock page scrolling during drag
  useEffect(() => {
    if (isDragging) {
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';
    } else {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    }
    
    // Cleanup on unmount
    return () => {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    };
  }, [isDragging]);

  // Initialize expanded state based on the abilities
  useEffect(() => {
    const initialExpandedState: string[] = [];
    // We could initialize all as collapsed, or some as expanded
    setExpandedItems(initialExpandedState);
  }, [abilities]);
  
  // Toggle ability expansion
  const handleToggleExpand = (abilityId: string) => {
    if (expandedItems.includes(abilityId)) {
      setExpandedItems(prev => prev.filter(id => id !== abilityId));
    } else {
      setExpandedItems(prev => [...prev, abilityId]);
    }
  };
  
  // Drag and drop handlers
  const handleDragStart = (index: number, e: React.DragEvent<HTMLDivElement>) => {
    console.log('Ability drag start:', index);
    setDraggedAbility(index);
    setIsDragging(true);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', index.toString());
  };
  
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>, index: number) => {
    e.preventDefault();
    setDragOverAbility(index);
  };
  
  const handleDragEnd = () => {
    console.log('Ability drag end');
    setDraggedAbility(null);
    setDragOverAbility(null);
    setIsDragging(false);
  };
  
  const handleDrop = (e: React.DragEvent<HTMLDivElement>, toIndex: number) => {
    e.preventDefault();
    console.log('Ability drop:', draggedAbility, '->', toIndex);
    if (draggedAbility !== null && draggedAbility !== toIndex && onReorderAbilities) {
      onReorderAbilities(draggedAbility, toIndex);
    }
    setDraggedAbility(null);
    setDragOverAbility(null);
    setIsDragging(false);
  };
  
  // Touch event handlers for mobile
  const handleTouchStart = (index: number, e: React.TouchEvent) => {
    console.log('Ability touch start:', index);
    setDraggedAbility(index);
    setIsDragging(true);
    setTouchStartY(e.touches[0].clientY);
    setTouchCurrentY(e.touches[0].clientY);
    e.stopPropagation();
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (draggedAbility === null) return;
    e.preventDefault(); // Prevent scrolling
    setTouchCurrentY(e.touches[0].clientY);
    
    // Find which ability we're hovering over
    const elementAtPoint = document.elementFromPoint(e.touches[0].clientX, e.touches[0].clientY);
    if (elementAtPoint) {
      const listItem = elementAtPoint.closest('[data-ability-index]');
      if (listItem) {
        const index = parseInt(listItem.getAttribute('data-ability-index') || '-1');
        if (index >= 0 && index !== draggedAbility) {
          setDragOverAbility(index);
        }
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    console.log('Ability touch end');
    if (draggedAbility !== null && dragOverAbility !== null && draggedAbility !== dragOverAbility && onReorderAbilities) {
      onReorderAbilities(draggedAbility, dragOverAbility);
    }
    setDraggedAbility(null);
    setDragOverAbility(null);
    setIsDragging(false);
    setTouchStartY(null);
    setTouchCurrentY(null);
    e.stopPropagation();
  };
  
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>, index: number) => {
    // Keyboard navigation for accessibility
    if (e.key === 'ArrowUp' && index > 0 && onReorderAbilities) {
      e.preventDefault();
      onReorderAbilities(index, index - 1);
    } else if (e.key === 'ArrowDown' && index < abilities.length - 1 && onReorderAbilities) {
      e.preventDefault();
      onReorderAbilities(index, index + 1);
    }
  };
  
  // If no abilities, show a message
  if (abilities.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 2 }}>
        <Typography variant="body2" color="text.secondary">
          No special combat abilities yet.
        </Typography>
      </Box>
    );
  }
  
  return (
    <List sx={{ p: 0 }}>
      {abilities.map((ability, index) => (
        <ListItem key={ability.id} disableGutters sx={{ display: 'block', mb: 2, p: 0 }}>
          <Paper 
            elevation={expandedItems.includes(ability.id) ? 3 : 1} 
            data-ability-index={index}
            onDragOver={(e) => handleDragOver(e, index)}
            onDrop={(e) => handleDrop(e, index)}
            sx={{ 
              overflow: 'hidden',
              border: ability.isFavoredAbility ? '1px solid' : 'none',
              borderColor: 'warning.main',
              ...(draggedAbility === index && { opacity: 0.5 }),
              ...(dragOverAbility === index && draggedAbility !== index && { 
                backgroundColor: 'primary.light'
              })
            }}
          >
            <AbilityCard
              ability={ability}
              isExpanded={expandedItems.includes(ability.id)}
              availableActions={availableActions}
              characterStamina={characterStamina}
              characterLevel={characterLevel}
              isDragging={draggedAbility === index}
              isDragOver={dragOverAbility === index}
              onToggleExpand={() => handleToggleExpand(ability.id)}
              onEdit={() => onEditAbility(ability)}
              onDelete={() => onDeleteAbility(ability)}
              onUse={() => onUseAbility(ability)}
              onDragStart={(e) => handleDragStart(index, e)}
              onDragEnd={handleDragEnd}
              onKeyDown={(e) => handleKeyDown(e, index)}
              onTouchStart={(e) => handleTouchStart(index, e)}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              stoneModifier={stoneModifier}
              hasChannelingStone={hasChannelingStone}
              hasFavoredAbilityFeature={hasFavoredAbilityFeature}
              onSetFavoredAbility={onSetFavoredAbility}
              onUpdateFavoredRange={onUpdateFavoredRange}
            />
          </Paper>
        </ListItem>
      ))}
    </List>
  );
};

export default AbilityList; 