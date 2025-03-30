/**
 * Format a to-hit value to a readable string
 * @param value The value representing the minimum d20 roll needed
 * @returns Formatted string (e.g., "10+ (55%)")
 */
export const formatToHit = (value: number): string => {
  return value >= 0 ? `+${value}` : `${value}`;
};

/**
 * Format a damage string
 * @param base Base damage (e.g. "1d6")
 * @param modifier Damage modifier (e.g. +2)
 * @returns Formatted damage string (e.g. "1d6+2")
 */
export const formatDamage = (base: string, modifier: number = 0): string => {
  if (!base) return '';
  
  if (modifier === 0) {
    return base;
  }
  
  const sign = modifier > 0 ? '+' : '';
  return `${base}${sign}${modifier}`;
};

/**
 * Format a cost value to a readable string
 * @param cost The cost value
 * @returns Formatted cost string
 */
export const formatCost = (cost: number): string => {
  return `${cost} stamina`;
};

/**
 * Format a list of strings into a comma-separated list
 * @param items Array of strings
 * @returns Comma-separated string
 */
export const formatList = (items: string[]): string => {
  if (!items || items.length === 0) return '';
  
  if (items.length === 1) return items[0];
  
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  
  const lastItem = items[items.length - 1];
  const otherItems = items.slice(0, items.length - 1);
  
  return `${otherItems.join(', ')}, and ${lastItem}`;
};

/**
 * Convert a number to a percent chance
 * @param value 
 * @returns 
 */
export const toPercentChance = (value: number): string => {
  return `${value}%`;
}; 