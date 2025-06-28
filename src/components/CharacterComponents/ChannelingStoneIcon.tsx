import React from 'react';
import { GiCutDiamond } from 'react-icons/gi';
import { FaGem } from 'react-icons/fa';

interface ChannelingStoneIconProps {
    stoneColor: string;
    size?: number;
    style?: React.CSSProperties;
}

const ChannelingStoneIcon: React.FC<ChannelingStoneIconProps> = ({ 
    stoneColor, 
    size = 20, 
    style = {} 
}) => {
    const getStoneColorHex = (stoneColor: string) => {
        const colorMap: { [key: string]: string } = {
            'None': '#666666',
            'White': '#FFFFFF',
            'Pink': '#FFC0CB',
            'Red': '#FF0000',
            'Orange': '#FFA500',
            'Yellow': '#FFFF00',
            'Green': '#008000',
            'Blue': '#0000FF',
            'Violet': '#8A2BE2',
            'Black': '#000000'
        };
        return colorMap[stoneColor] || '#666666';
    };

    const getContrastBackgroundColor = (stoneColor: string) => {
        const backgroundMap: { [key: string]: string } = {
            'None': '#f0f0f0',
            'White': '#333333',
            'Pink': '#4a4a4a',
            'Red': '#f0f0f0',
            'Orange': '#4a4a4a',
            'Yellow': '#4a4a4a',
            'Green': '#f0f0f0',
            'Blue': '#f0f0f0',
            'Violet': '#f0f0f0',
            'Black': '#f0f0f0'
        };
        return backgroundMap[stoneColor] || '#f0f0f0';
    };

    // If no stone is selected, show the gem icon
    if (!stoneColor || stoneColor === 'None') {
        return (
            <FaGem 
                style={{ 
                    fontSize: `${size}px`,
                    color: '#666666',
                    ...style 
                }} 
            />
        );
    }

    // Calculate container size (slightly larger than icon)
    const containerSize = Math.round(size * 1.4);
    const iconSize = Math.round(size * 0.7);

    return (
        <div
            style={{
                backgroundColor: getContrastBackgroundColor(stoneColor),
                borderRadius: '50%',
                width: `${containerSize}px`,
                height: `${containerSize}px`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                ...style
            }}
        >
            <GiCutDiamond 
                style={{ 
                    color: getStoneColorHex(stoneColor),
                    fontSize: `${iconSize}px`
                }} 
            />
        </div>
    );
};

export default ChannelingStoneIcon;
