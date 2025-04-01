import { AbilityCategory, AbilityOptionType, DamageOption, MovementOption, EffectOption, AbilityOptionTypeType } from '../../../types/SpecialCombatAbility';
import damageAbilities from './damageAbilities.json';
import movementAbilities from './movementAbilities.json';
import effectAbilities from './effectAbilities.json';

// Interface to match the JSON file structure
interface RawAbilityCategory {
  id: string;
  name: string;
  description: string;
  options: Record<string, {
    name: string;
    description: string;
    type: string;
    subType: string;
    value: string;
    cost: number;
    exclusive: boolean;
  }>;
}

// Function to transform raw JSON data to expected AbilityCategory format
const transformToAbilityCategory = (rawCategory: RawAbilityCategory): AbilityCategory => {
  const transformedOptions: Record<string, Omit<AbilityOptionTypeType, 'id'>> = {};
  
  // Transform each option
  Object.entries(rawCategory.options).forEach(([id, option]) => {
    transformedOptions[id] = {
      ...option,
      damageModifier: 0, // Default value
      toHitModifier: 0,  // Default value
      category: rawCategory.id,
      // Keep the rest of the properties from the original
    } as Omit<AbilityOptionTypeType, 'id'>;
  });
  
  return {
    id: rawCategory.id,
    name: rawCategory.name,
    description: rawCategory.description,
    options: transformedOptions
  };
};

// Export individual ability categories after transformation
export const damage: AbilityCategory = transformToAbilityCategory(damageAbilities as RawAbilityCategory);
export const movement: AbilityCategory = transformToAbilityCategory(movementAbilities as RawAbilityCategory);
export const effect: AbilityCategory = transformToAbilityCategory(effectAbilities as RawAbilityCategory);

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
  
  // Convert options object to array with IDs
  const optionsArray = Object.entries(options).map(([id, option]) => ({
    ...option,
    id,
    // Make sure the type property is properly set based on the category
    type: type as 'damage' | 'movement' | 'effect'
  })) as AbilityOptionType[];
  
  if (subType) {
    return optionsArray.filter(option => 
      (option as DamageOption | MovementOption | EffectOption).subType === subType
    );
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