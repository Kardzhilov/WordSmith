import React from 'react';
import { Character } from '../../types/Character';
import { TextField, Typography, Box } from '@mui/material';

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
        <Box>
            <Typography variant="h5">Words</Typography>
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
                        />
                    </Box>
                ))}
            </Box>
        </Box>
    );
};

export default CharacterWords;
