import CharacterSpecialCombatAbilities from './Main';

// Export the main component as the default export
export default CharacterSpecialCombatAbilities;

// Also export individual components for potential direct use
export { default as AbilityList } from './AbilityList';
export { default as AbilityCard } from './AbilityCard';
export { default as AbilityModal } from './AbilityModal';
export { default as OptionsList } from './OptionsList';

// Export utility functions
export * from './utils/abilityUtils';
export * from './utils/formatUtils'; 