import { v4 as uuidv4 } from 'uuid';
import { Character } from '../../../../types/Character';
import { SpecialCombatAbility, AbilityOptionType } from '../../../../types/SpecialCombatAbility';
import damageAbilities from '../../../../data/combat/specialAbility/damageAbilities.json';
import effectAbilities from '../../../../data/combat/specialAbility/effectAbilities.json';
import movementAbilities from '../../../../data/combat/specialAbility/movementAbilities.json';

// Define component type for type safety
export interface AbilityComponent {
  name: string;
  description: string;
  type: string;
  subType: string;
  value: string;
  cost: number;
  exclusive?: boolean;
  costMultiplier?: number;
}

/** Component info for display purposes */
export interface ComponentInfo {
  id: string;
  name: string;
  description: string;
  subType: string;
  value: string;
  cost: number;
  exclusive?: boolean;
}

/** Return type of getComponentsForDisplay */
export interface ComponentsForDisplay {
  damage: ComponentInfo[];
  effect: ComponentInfo[];
  movement: ComponentInfo[];
  totalCost: number;
}

// Define options type for type safety
export interface AbilityOptions {
  [key: string]: AbilityComponent;
}

// All available categories
type AbilityCategory = 'damage' | 'effect' | 'movement';

// Category classification
type CategoryClassification = 'primary' | 'secondary' | 'tertiary';

/**
 * Calculate the maximum number of special abilities a character can have
 * @param character The character to calculate for
 * @returns The maximum number of special abilities
 */
export const calculateMaxSpecialAbilities = (character: Character): number => {
  // Use character level directly instead of dividing by 2
  const baseByLevel = character.level || 0;
  
  const modifierBonus = character.modifiers?.numSpecialAbilities || 0;
  
  return baseByLevel + modifierBonus;
};

/**
 * Generate a summary text for an ability
 * @param ability The ability to generate a summary for
 * @returns A summary string
 */
export const generateAbilitySummary = (ability: SpecialCombatAbility): string => {
  // Get components information
  const componentInfo = getComponentsForDisplay(ability.componentIds || []);
  const componentTypes = [];
  
  if (componentInfo.damage.length > 0) componentTypes.push('Damage');
  if (componentInfo.effect.length > 0) componentTypes.push('Effect');
  if (componentInfo.movement.length > 0) componentTypes.push('Movement');
  
  const components = componentTypes.length > 0 
    ? `[${componentTypes.join(', ')}]` 
    : '';
  
  // Create summary
  if (ability.description.length > 60) {
    return `${ability.description.substring(0, 60)}... ${components}`;
  }
  
  return `${ability.description} ${components}`;
};

/**
 * Helper function to get category classification
 * @param category Category to check
 * @param primaryCategory The primary category selected by the user
 * @param selectedCategories All categories that have components selected
 * @returns Classification of the category as 'primary', 'secondary', 'tertiary', or null
 */
const getCategoryClassification = (
  category: AbilityCategory | null, 
  primaryCategory: AbilityCategory | null,
  selectedCategories: AbilityCategory[]
): CategoryClassification | null => {
  if (!category || selectedCategories.length === 0) return null;
  
  if (category === primaryCategory) return 'primary';
  
  if (selectedCategories.length === 2) return 'secondary';
  
  if (selectedCategories.length === 3) return 'tertiary';
  
  return null;
};

/**
 * Helper function to get component category
 * @param componentId The ID of the component
 * @returns The category of the component or null if not found
 */
export const getComponentCategory = (componentId: string): AbilityCategory | null => {
  if (Object.keys(damageAbilities.options).includes(componentId)) return 'damage';
  if (Object.keys(effectAbilities.options).includes(componentId)) return 'effect';
  if (Object.keys(movementAbilities.options).includes(componentId)) return 'movement';
  return null;
};

/**
 * Get an ability option by its ID
 * @param id The ID of the option to retrieve
 * @returns The ability option or undefined if not found
 */
export const getAbilityOptionById = (id: string): AbilityOptionType | undefined => {
  const abilityOptions: AbilityOptionType[] = [
    {
      id: 'opt1',
      name: 'Increased Power',
      description: 'Increases damage but costs more stamina',
      cost: 2,
      toHitModifier: 0,
      damageModifier: 2,
      category: 'damage'
    },
    {
      id: 'opt2',
      name: 'Increased Accuracy',
      description: 'Better chance to hit but costs more stamina',
      cost: 2,
      toHitModifier: 10,
      damageModifier: 0,
      category: 'accuracy'
    },
    {
      id: 'opt3',
      name: 'Area Effect',
      description: 'Affects multiple targets',
      cost: 3,
      toHitModifier: -5,
      damageModifier: 0,
      category: 'area'
    },
    {
      id: 'opt4',
      name: 'Quick Cast',
      description: 'Reduce stamina cost but also reduces effect',
      cost: -1,
      toHitModifier: -5,
      damageModifier: -1,
      category: 'casting'
    },
    {
      id: 'opt5',
      name: 'Lingering Effect',
      description: 'Effect continues for 2 turns',
      cost: 2,
      toHitModifier: 0,
      damageModifier: 0,
      category: 'duration'
    }
  ];
  return abilityOptions.find(option => option.id === id);
};

/**
 * Get all available ability options
 * @returns Array of all ability options
 */
export const getAllAbilityOptions = (): AbilityOptionType[] => {
  const abilityOptions: AbilityOptionType[] = [
    {
      id: 'opt1',
      name: 'Increased Power',
      description: 'Increases damage but costs more stamina',
      cost: 2,
      toHitModifier: 0,
      damageModifier: 2,
      category: 'damage'
    },
    {
      id: 'opt2',
      name: 'Increased Accuracy',
      description: 'Better chance to hit but costs more stamina',
      cost: 2,
      toHitModifier: 10,
      damageModifier: 0,
      category: 'accuracy'
    },
    {
      id: 'opt3',
      name: 'Area Effect',
      description: 'Affects multiple targets',
      cost: 3,
      toHitModifier: -5,
      damageModifier: 0,
      category: 'area'
    },
    {
      id: 'opt4',
      name: 'Quick Cast',
      description: 'Reduce stamina cost but also reduces effect',
      cost: -1,
      toHitModifier: -5,
      damageModifier: -1,
      category: 'casting'
    },
    {
      id: 'opt5',
      name: 'Lingering Effect',
      description: 'Effect continues for 2 turns',
      cost: 2,
      toHitModifier: 0,
      damageModifier: 0,
      category: 'duration'
    }
  ];
  return [...abilityOptions];
};

/**
 * Calculate the total cost of an ability based on selected components and category priority
 * @param selectedComponentIds The IDs of the components to calculate cost for
 * @param primaryCategory The primary category selected by the user
 * @param selectedCategories All categories that have components selected
 * @returns The total cost of the ability
 */
export const calculateAbilityTotalCost = (
  selectedComponentIds: string[], 
  primaryCategory: 'damage' | 'effect' | 'movement' | null,
  selectedCategories: ('damage' | 'effect' | 'movement')[]
): number => {
  const allComponents = {
    ...damageAbilities.options,
    ...effectAbilities.options,
    ...movementAbilities.options
  } as AbilityOptions;
  
  // Map component IDs to their categories
  const componentCategories: Record<string, 'damage' | 'effect' | 'movement'> = {};
  
  // Categorize all components
  Object.entries(damageAbilities.options).forEach(([id]) => {
    componentCategories[id] = 'damage';
  });
  
  Object.entries(effectAbilities.options).forEach(([id]) => {
    componentCategories[id] = 'effect';
  });
  
  Object.entries(movementAbilities.options).forEach(([id]) => {
    componentCategories[id] = 'movement';
  });
  
  // If no primary category is set but components are selected,
  // determine primary category based on selected components
  const usedPrimaryCategory = primaryCategory || 
    (selectedCategories.length > 0 ? selectedCategories[0] : null);
  
  let totalCost = 0;
  
  selectedComponentIds.forEach(id => {
    if (allComponents[id]) {
      const componentCategory = componentCategories[id];
      const baseCost = allComponents[id].cost;
      
      // Determine the category classification
      const classification = getCategoryClassification(
        componentCategory, 
        usedPrimaryCategory, 
        selectedCategories
      );
      
      // Apply cost based on category classification
      switch (classification) {
        case 'primary':
          totalCost += baseCost;
          break;
        case 'secondary':
          totalCost += baseCost === 0 ? 1 : baseCost * 2;
          break;
        case 'tertiary':
          totalCost += baseCost === 0 ? 2 : baseCost * 3;
          break;
        default:
          totalCost += baseCost;
      }
    }
  });
  
  // Apply damage type cost multiplier (e.g., Magic = 1.5x, elemental = 2.0x)
  let costMultiplier = 1.0;
  selectedComponentIds.forEach(id => {
    const component = allComponents[id];
    if (component?.costMultiplier != null) {
      costMultiplier = component.costMultiplier;
    }
  });
  if (costMultiplier !== 1.0) {
    totalCost = Math.ceil(totalCost * costMultiplier);
  }
  
  return Math.max(1, totalCost); // Minimum cost of 1
};

/**
 * Determine which categories contain selected components
 * @param selectedComponentIds The IDs of the selected components
 * @returns Array of category names that have components selected
 */
export const getCategoriesWithSelectedComponents = (
  selectedComponentIds: string[]
): ('damage' | 'effect' | 'movement')[] => {
  const categories: ('damage' | 'effect' | 'movement')[] = [];
  
  // Check if any damage components are selected
  const hasDamageComponents = selectedComponentIds.some(id => 
    Object.keys(damageAbilities.options).includes(id)
  );
  
  // Check if any effect components are selected
  const hasEffectComponents = selectedComponentIds.some(id => 
    Object.keys(effectAbilities.options).includes(id)
  );
  
  // Check if any movement components are selected
  const hasMovementComponents = selectedComponentIds.some(id => 
    Object.keys(movementAbilities.options).includes(id)
  );
  
  if (hasDamageComponents) categories.push('damage');
  if (hasEffectComponents) categories.push('effect');
  if (hasMovementComponents) categories.push('movement');
  
  return categories;
};

/**
 * Filter components by category
 * @param selectedComponentIds The IDs of the selected components
 * @param category The category to filter by
 * @returns Array of component IDs that belong to the specified category
 */
export const getComponentsInCategory = (
  selectedComponentIds: string[],
  category: 'damage' | 'effect' | 'movement'
): string[] => {
  const categoryComponents = Object.keys(
    category === 'damage' 
      ? damageAbilities.options 
      : category === 'effect' 
        ? effectAbilities.options 
        : movementAbilities.options
  );
  
  return selectedComponentIds.filter(id => categoryComponents.includes(id));
};

/**
 * Check if a component has exclusive selection
 * @param componentId The ID of the component to check
 * @returns Boolean indicating whether the component has exclusive selection
 */
export const isComponentExclusive = (componentId: string): boolean => {
  const allComponents = {
    ...damageAbilities.options,
    ...effectAbilities.options,
    ...movementAbilities.options
  } as AbilityOptions;

  return allComponents[componentId]?.exclusive || false;
};

/**
 * Get the subType of a component
 * @param componentId The ID of the component
 * @returns The subType of the component or null if not found
 */
export const getComponentSubType = (componentId: string): string | null => {
  const allComponents = {
    ...damageAbilities.options,
    ...effectAbilities.options,
    ...movementAbilities.options
  } as AbilityOptions;

  return allComponents[componentId]?.subType || null;
};

/**
 * Get all components from a specific category with cost 0
 * @param category The category to get components from
 * @returns Array of component IDs with cost 0
 */
export const getZeroCostComponentsForCategory = (category: 'damage' | 'effect' | 'movement'): string[] => {
  const options = category === 'damage' 
    ? damageAbilities.options 
    : category === 'effect' 
      ? effectAbilities.options 
      : movementAbilities.options;
  
  const zeroCostComponents: string[] = [];
  
  Object.entries(options).forEach(([id, component]) => {
    if (component.cost === 0) {
      zeroCostComponents.push(id);
    }
  });
  
  return zeroCostComponents;
};

/**
 * Generate a unique ID for a new ability
 * @returns A unique ID string
 */
export const generateAbilityId = (): string => {
  return `ability_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
};

/**
 * Create a new empty ability with default values
 * @returns A new ability object
 */
export const createEmptyAbility = (): SpecialCombatAbility => {
  return {
    id: uuidv4(),
    name: '',
    description: '',
    characterId: '',
    totalCost: 0,
    baseCost: 0,
    successChance: 0,
    optionIds: [],
    componentIds: [],
    selectedWords: []
  };
};

/**
 * Get all ability components by type
 * @param type The type of components to retrieve
 * @returns The ability components for the specified type
 */
export const getAbilityComponents = (type: 'damage' | 'effect' | 'movement'): AbilityOptions => {
  switch (type) {
    case 'damage':
      return damageAbilities.options as AbilityOptions;
    case 'effect':
      return effectAbilities.options as AbilityOptions;
    case 'movement':
      return movementAbilities.options as AbilityOptions;
    default:
      return {} as AbilityOptions;
  }
};

/**
 * Get all ability components
 * @returns An object containing all ability components
 */
export const getAllAbilityComponents = () => {
  return {
    damage: damageAbilities.options as AbilityOptions,
    effect: effectAbilities.options as AbilityOptions,
    movement: movementAbilities.options as AbilityOptions
  };
};

/**
 * Format a component for display
 * @param componentId The ID of the component to format
 * @returns The formatted component
 */
export const formatComponent = (componentId: string) => {
  const allComponents = {
    ...damageAbilities.options,
    ...effectAbilities.options,
    ...movementAbilities.options
  } as AbilityOptions;
  
  const component = allComponents[componentId];
  if (!component) return null;
  
  return {
    id: componentId,
    name: component.name,
    description: component.description,
    type: component.type,
    subType: component.subType,
    value: component.value,
    cost: component.cost,
    exclusive: component.exclusive
  };
};

/**
 * Calculate hit modifier based on component IDs and character level
 * @param componentIds The component IDs to calculate hit modifier for
 * @param characterLevel The character's level
 * @returns The hit modifier
 */
export const getHitModifier = (componentIds: string[] = [], characterLevel: number = 1): number => {
  // Calculate total cost
  const selectedCategories = getCategoriesWithSelectedComponents(componentIds);
  
  // Use null for the primary category since we're just getting a base cost
  const totalCost = calculateAbilityTotalCost(componentIds, null, selectedCategories);
  
  // Apply the formula: (Level - Cost) * 3
  return (characterLevel - totalCost) * 3;
};

/**
 * Get component details for display
 * @param componentIds Array of component IDs
 * @returns Object with grouped components by type
 */
export const getComponentsForDisplay = (componentIds: string[] = []) => {
  const allComponents = {
    ...damageAbilities.options,
    ...effectAbilities.options,
    ...movementAbilities.options
  } as AbilityOptions;
  
  const result: ComponentsForDisplay = {
    damage: [] as ComponentInfo[],
    effect: [] as ComponentInfo[],
    movement: [] as ComponentInfo[],
    totalCost: 0
  };
  
  componentIds.forEach(id => {
    const component = allComponents[id];
    if (!component) return;
    
    const componentInfo = {
      id,
      name: component.name,
      description: component.description,
      subType: component.subType,
      value: component.value,
      cost: component.cost,
      exclusive: component.exclusive
    };
    
    // Group by type
    if (component.type === 'damage') {
      result.damage.push(componentInfo);
    } else if (component.type === 'effect') {
      result.effect.push(componentInfo);
    } else if (component.type === 'movement') {
      result.movement.push(componentInfo);
    }
    
    result.totalCost += component.cost;
  });
  
  return result;
};

/**
 * Get all range options for a specific ability category
 * @param category The ability category (damage, effect, movement)
 * @returns Array of formatted range options with name and cost
 */
export const getRangeOptionsForCategory = (category: 'damage' | 'effect' | 'movement' | null): string[] => {
  if (!category) return [];
  
  // Get the appropriate options based on category
  const options = getAbilityComponents(category);
  
  // Extract just the range options
  const rangeOptions = Object.entries(options)
    .filter(([_key, component]) => component.subType === 'range')
    .map(([_id, component]) => `${component.name} (Cost: ${component.cost})`)
    .sort((a, b) => {
      // Sort by cost (extract cost number from string)
      const costA = parseInt(a.match(/Cost: (\d+)/)?.[1] || '0');
      const costB = parseInt(b.match(/Cost: (\d+)/)?.[1] || '0');
      return costA - costB;
    });
  
  return rangeOptions;
}; 