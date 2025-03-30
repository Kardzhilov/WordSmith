import React from 'react';
import { Character } from '../../types/Character';
import { TextField, Typography, Box, Tooltip } from '@mui/material';
import { FaInfoCircle } from 'react-icons/fa';
import { getStoneColorEmoji } from '../../utils/colorUtils';
import { StoneColorCircle } from '../common/StoneColorCircle';

type CharacterWordsProps = {
    character: Character;
    handleWordChange: (index: number, value: string) => void;
};

const textFieldSx = {
    width: '100%',
    '& .MuiInputBase-root': {
        height: '40px', // Adjusts the height of the input field
    },
    '& .MuiOutlinedInput-input': {
        padding: '8px', // Reduces inner padding
    },
    '& .MuiInputLabel-root': {
        top: '-4px', // Adjusts the label position when not focused
        fontSize: '14px', // Optional: Match label font size to input text
    },
    '& .MuiInputLabel-shrink': {
        top: '4px', // Adjust label when focused or filled
    },
};

const CharacterWords: React.FC<CharacterWordsProps> = ({ character, handleWordChange }) => {
    // Check if the character has a channeling stone
    const hasChannelingStone = character.channelingStone && character.channelingStone !== 'None';
    
    // Guard against undefined words array
    if (!character.words) {
        return (
            <Box>
                <Typography variant="h5">Words</Typography>
                <Typography color="text.secondary">No words available</Typography>
            </Box>
        );
    }

    // Ensure words array exists and has elements
    const words = Array.isArray(character.words) ? character.words : ["", "", ""];
    const columns = Math.min(3, Math.ceil(words.length / 10)); // Adjust the number of columns based on the number of words

    return (
        <Box sx={{ 
            opacity: hasChannelingStone ? 1 : 0.5,
            position: 'relative'
        }}>
            <Typography variant="h5" sx={{ display: 'flex', alignItems: 'center' }}>
                {hasChannelingStone && (
                    <StoneColorCircle 
                        color={character.channelingStone || 'None'} 
                        size={20} 
                        style={{ marginRight: '8px' }}
                    />
                )}
                Words
                {!hasChannelingStone && (
                    <Tooltip title="A channeling stone is required to use words. Select one in the Inventory tab.">
                        <Box component="span" sx={{ display: 'inline-flex', ml: 1 }}>
                            <FaInfoCircle />
                        </Box>
                    </Tooltip>
                )}
            </Typography>
            <Box
                sx={{
                    display: 'grid',
                    gridTemplateColumns: `repeat(${columns}, 1fr)`,
                    columnGap: '5px', // Adjust the gap between columns
                    maxHeight: '600px', // Adjust the max height as needed
                    overflowY: 'auto', // Enable vertical scrolling if needed
                    '@media (max-width: 900px)': {
                        gridTemplateColumns: 'repeat(2, 1fr)', // 2 columns for medium screens
                    },
                    '@media (max-width: 700px)': {
                        gridTemplateColumns: 'repeat(1, 1fr)', // 1 column for small screens
                    },
                }}
            >
                {words.map((word, index) => (
                    <Box key={index} mb={0.65}> {/* Adjust margin-bottom as needed */}
                        <TextField
                            sx={textFieldSx}
                            label={word ? "" : `Word ${index + 1}`} // Show label conditionally
                            value={word || ""}
                            onChange={(e) => handleWordChange(index, e.target.value)}
                            variant="outlined"
                            fullWidth
                            disabled={!hasChannelingStone}
                        />
                    </Box>
                ))}
            </Box>
            {!hasChannelingStone && (
                <Box sx={{ 
                    position: 'absolute', 
                    top: '50%', 
                    left: '50%', 
                    transform: 'translate(-50%, -50%)',
                    backgroundColor: 'rgba(0,0,0,0.1)',
                    p: 2,
                    borderRadius: 2,
                    textAlign: 'center',
                    pointerEvents: 'none'
                }}>
                    <Typography variant="h6">
                        Channeling Stone Required
                    </Typography>
                    <Typography variant="body2">
                        Select a stone in the Inventory tab to activate words
                    </Typography>
                </Box>
            )}
        </Box>
    );
};

export default CharacterWords;
