import React from 'react';
import { getStoneColorValue } from '../../utils/colorUtils';

interface StoneColorCircleProps {
  color: string;
  size?: number;
  style?: React.CSSProperties;
}

/**
 * Renders a colored circle for a channeling stone
 * @param color The stone color name
 * @param size The size of the circle in pixels (default: 15)
 * @param style Additional style properties to apply
 * @returns JSX for a colored circle or an X emoji for None
 */
export const StoneColorCircle: React.FC<StoneColorCircleProps> = ({ 
  color, 
  size = 15,
  style = {}
}) => {
  if (color === 'None') {
    return <span style={{ fontSize: size, ...style }}>❌</span>;
  }
  
  return (
    <span
      role="img"
      aria-label={`${color} channeling stone`}
      style={{
        display: 'inline-block',
        width: size,
        height: size,
        borderRadius: '50%',
        backgroundColor: getStoneColorValue(color),
        border: '1px solid var(--ws-border-strong)',
        marginRight: 4,
        verticalAlign: 'middle',
        ...style
      }}
    />
  );
}; 