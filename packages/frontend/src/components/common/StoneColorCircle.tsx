import React from 'react';
import { getStoneColorValue } from '../../utils/colorUtils';

interface StoneColorCircleProps {
  color: string;
  size?: number;
  style?: React.CSSProperties;
}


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