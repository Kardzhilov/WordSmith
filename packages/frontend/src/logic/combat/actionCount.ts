import actionCount from '../../data/combat/actionCount.json';

/**
 * Compute the number of actions a character gets at the start of a turn for a
 * given stamina value, based on the stamina→actions ranges in actionCount.json.
 */
export function actionsForStamina(stamina: number): number {
  const ranges = actionCount.Actions.Stamina as Record<string, string>;
  for (const [actionValue, range] of Object.entries(ranges)) {
    if (range.includes('-')) {
      const [min, max] = range.split('-').map(Number);
      if (stamina >= min && stamina <= max) return Number(actionValue);
    } else if (range.includes('+')) {
      const min = Number(range.replace('+', ''));
      if (stamina >= min) return Number(actionValue);
    } else if (range === '0' && stamina === 0) {
      return Number(actionValue);
    }
  }
  return 0;
}
