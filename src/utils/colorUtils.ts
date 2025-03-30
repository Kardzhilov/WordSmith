/**
 * Maps stone colors to their corresponding emoji representation
 * @param color The color name to map to an emoji
 * @returns The corresponding emoji for the given color
 */
export const getStoneColorEmoji = (color: string): string => {
  const emojiMap: {[key: string]: string} = {
    'None': '❌',
    'White': '⚪',
    'Pink': '🔴', // Light red circle for pink
    'Red': '🔴',
    'Orange': '🟠',
    'Yellow': '🟡',
    'Green': '🟢',
    'Blue': '🔵',
    'Violet': '🟣',
    'Black': '⚫'
  };
  return emojiMap[color] || '⚪';
}; 