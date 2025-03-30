/**
 * Maps stone colors to their corresponding emoji representation
 * @param color The color name to map to an emoji
 * @returns The corresponding emoji for None or empty string for other colors
 */
export const getStoneColorEmoji = (color: string): string => {
  if (color === 'None') {
    return '❌';
  } else {
    return ''; // Return empty string for other colors, as we'll use colored circles
  }
};

/**
 * Gets the CSS color value for a stone color name
 * @param color The stone color name
 * @returns The corresponding CSS color value
 */
export const getStoneColorValue = (color: string): string => {
  const colorMap: {[key: string]: string} = {
    'White': '#ffffff',
    'Pink': '#ff69b4',
    'Red': '#ff0000',
    'Orange': '#ffa500',
    'Yellow': '#ffff00',
    'Green': '#00ff00',
    'Blue': '#0000ff',
    'Violet': '#8a2be2',
    'Black': '#000000'
  };
  return colorMap[color] || '#cccccc';
}; 