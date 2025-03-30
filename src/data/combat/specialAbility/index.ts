import { AbilityCategory, AbilityOptionType, DamageOption, MovementOption, EffectOption } from '../../../types/SpecialCombatAbility';
import damageAbilities from './damageAbilities.json';
import movementAbilities from './movementAbilities.json';
import effectAbilities from './effectAbilities.json';

// Export individual ability categories
export const damage: AbilityCategory = damageAbilities as AbilityCategory;
export const movement: AbilityCategory = movementAbilities as AbilityCategory;
export const effect: AbilityCategory = effectAbilities as AbilityCategory;

// Export all ability categories together
export const allAbilityCategories: AbilityCategory[] = [
  damage,
  movement,
  effect
];

// Helper function to get all options by type
export const getOptionsByType = (type: 'damage' | 'movement' | 'effect', subType?: string): AbilityOptionType[] => {
  let options: Record<string, Omit<AbilityOptionType, "id">> = {};
  
  switch(type) {
    case 'damage':
      options = damage.options;
      break;
    case 'movement':
      options = movement.options;
      break;
    case 'effect':
      options = effect.options;
      break;
    default:
      options = {};
  }
  
  // Convert options object to array with IDs and proper type casting
  const optionsArray = Object.entries(options).map(([id, option]) => {
    // Create a complete option with id
    const completeOption = {
      ...option,
      id
    };
    
    // Cast to the specific type based on the 'type' property
    if (option.type === 'damage') {
      return completeOption as DamageOption;
    } else if (option.type === 'movement') {
      return completeOption as MovementOption;
    } else {
      return completeOption as EffectOption;
    }
  });
  
  if (subType) {
    return optionsArray.filter(option => option.subType === subType);
  }
  
  return optionsArray;
};

// Utility function to calculate ability success chance based on total cost
export const calculateSuccessChance = (totalCost: number, characterLevel: number): number => {
  // New formula: (character level - stamina cost) * 3
  return (characterLevel - totalCost) * 3;
};

export default {
  damage,
  movement,
  effect,
  allAbilityCategories,
  getOptionsByType,
  calculateSuccessChance
}; 