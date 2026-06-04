
export const formatToHit = (value: number): string => {
  return value >= 0 ? `+${value}` : `${value}`;
};


export const formatDamage = (base: string, modifier: number = 0): string => {
  if (!base) return '';

  if (modifier === 0) {
    return base;
  }

  const sign = modifier > 0 ? '+' : '';
  return `${base}${sign}${modifier}`;
};


export const formatCost = (cost: number): string => {
  return `${cost} stamina`;
};


export const formatList = (items: string[]): string => {
  if (!items || items.length === 0) return '';

  if (items.length === 1) return items[0];

  if (items.length === 2) return `${items[0]} and ${items[1]}`;

  const lastItem = items[items.length - 1];
  const otherItems = items.slice(0, items.length - 1);

  return `${otherItems.join(', ')}, and ${lastItem}`;
};


export const toPercentChance = (value: number): string => {
  return `${value}%`;
};