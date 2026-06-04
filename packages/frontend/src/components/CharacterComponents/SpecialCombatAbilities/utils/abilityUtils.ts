import { v4 as uuidv4 } from 'uuid';
import { Character } from '../../../../types/Character';
import { SpecialCombatAbility, AbilityOptionType } from '../../../../types/SpecialCombatAbility';
import damageAbilities from '../../../../data/combat/specialAbility/damageAbilities.json';
import effectAbilities from '../../../../data/combat/specialAbility/effectAbilities.json';
import movementAbilities from '../../../../data/combat/specialAbility/movementAbilities.json';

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


export interface ComponentInfo {
  id: string;
  name: string;
  description: string;
  subType: string;
  value: string;
  cost: number;
  exclusive?: boolean;
}


export interface ComponentsForDisplay {
  damage: ComponentInfo[];
  effect: ComponentInfo[];
  movement: ComponentInfo[];
  totalCost: number;
}

export interface AbilityOptions {
  [key: string]: AbilityComponent;
}

type AbilityCategory = 'damage' | 'effect' | 'movement';

type CategoryClassification = 'primary' | 'secondary' | 'tertiary';


export const calculateMaxSpecialAbilities = (character: Character): number => {
  const baseByLevel = character.level || 0;

  const modifierBonus = character.modifiers?.numSpecialAbilities || 0;

  return baseByLevel + modifierBonus;
};


export const generateAbilitySummary = (ability: SpecialCombatAbility): string => {
  const componentInfo = getComponentsForDisplay(ability.componentIds || []);
  const componentTypes = [];

  if (componentInfo.damage.length > 0) componentTypes.push('Damage');
  if (componentInfo.effect.length > 0) componentTypes.push('Effect');
  if (componentInfo.movement.length > 0) componentTypes.push('Movement');

  const components = componentTypes.length > 0
    ? `[${componentTypes.join(', ')}]`
    : '';

  if (ability.description.length > 60) {
    return `${ability.description.substring(0, 60)}... ${components}`;
  }

  return `${ability.description} ${components}`;
};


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


export const getComponentCategory = (componentId: string): AbilityCategory | null => {
  if (Object.keys(damageAbilities.options).includes(componentId)) return 'damage';
  if (Object.keys(effectAbilities.options).includes(componentId)) return 'effect';
  if (Object.keys(movementAbilities.options).includes(componentId)) return 'movement';
  return null;
};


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

  const componentCategories: Record<string, 'damage' | 'effect' | 'movement'> = {};

  Object.entries(damageAbilities.options).forEach(([id]) => {
    componentCategories[id] = 'damage';
  });

  Object.entries(effectAbilities.options).forEach(([id]) => {
    componentCategories[id] = 'effect';
  });

  Object.entries(movementAbilities.options).forEach(([id]) => {
    componentCategories[id] = 'movement';
  });

  const usedPrimaryCategory = primaryCategory ||
    (selectedCategories.length > 0 ? selectedCategories[0] : null);

  let totalCost = 0;

  selectedComponentIds.forEach(id => {
    if (allComponents[id]) {
      const componentCategory = componentCategories[id];
      const baseCost = allComponents[id].cost;

      const classification = getCategoryClassification(
        componentCategory,
        usedPrimaryCategory,
        selectedCategories
      );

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

  return Math.max(1, totalCost);
};


export const getCategoriesWithSelectedComponents = (
  selectedComponentIds: string[]
): ('damage' | 'effect' | 'movement')[] => {
  const categories: ('damage' | 'effect' | 'movement')[] = [];

  const hasDamageComponents = selectedComponentIds.some(id =>
    Object.keys(damageAbilities.options).includes(id)
  );

  const hasEffectComponents = selectedComponentIds.some(id =>
    Object.keys(effectAbilities.options).includes(id)
  );

  const hasMovementComponents = selectedComponentIds.some(id =>
    Object.keys(movementAbilities.options).includes(id)
  );

  if (hasDamageComponents) categories.push('damage');
  if (hasEffectComponents) categories.push('effect');
  if (hasMovementComponents) categories.push('movement');

  return categories;
};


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


export const isComponentExclusive = (componentId: string): boolean => {
  const allComponents = {
    ...damageAbilities.options,
    ...effectAbilities.options,
    ...movementAbilities.options
  } as AbilityOptions;

  return allComponents[componentId]?.exclusive || false;
};


export const getComponentSubType = (componentId: string): string | null => {
  const allComponents = {
    ...damageAbilities.options,
    ...effectAbilities.options,
    ...movementAbilities.options
  } as AbilityOptions;

  return allComponents[componentId]?.subType || null;
};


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


export const generateAbilityId = (): string => {
  return `ability_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
};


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


export const getAllAbilityComponents = () => {
  return {
    damage: damageAbilities.options as AbilityOptions,
    effect: effectAbilities.options as AbilityOptions,
    movement: movementAbilities.options as AbilityOptions
  };
};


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


export const getHitModifier = (componentIds: string[] = [], characterLevel: number = 1): number => {
  const selectedCategories = getCategoriesWithSelectedComponents(componentIds);

  const totalCost = calculateAbilityTotalCost(componentIds, null, selectedCategories);

  return (characterLevel - totalCost) * 3;
};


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


export const getRangeOptionsForCategory = (category: 'damage' | 'effect' | 'movement' | null): string[] => {
  if (!category) return [];

  const options = getAbilityComponents(category);

  const rangeOptions = Object.entries(options)
    .filter(([_key, component]) => component.subType === 'range')
    .map(([_id, component]) => `${component.name} (Cost: ${component.cost})`)
    .sort((a, b) => {
      const costA = parseInt(a.match(/Cost: (\d+)/)?.[1] || '0');
      const costB = parseInt(b.match(/Cost: (\d+)/)?.[1] || '0');
      return costA - costB;
    });

  return rangeOptions;
};