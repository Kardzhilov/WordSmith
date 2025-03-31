import React from 'react';
import { Character } from '../../types/Character';
import { TextField, Typography, Box, Tooltip, useTheme, useMediaQuery } from '@mui/material';
import { FaInfoCircle } from 'react-icons/fa';
import { getStoneColorEmoji } from '../../utils/colorUtils';
import { StoneColorCircle } from '../common/StoneColorCircle';
import './CharacterWords.css';

type CharacterWordsProps = {
    character: Character;
    handleWordChange: (index: number, value: string) => void;
};

const CharacterWords: React.FC<CharacterWordsProps> = ({ character, handleWordChange }) => {
    // Check if the character has a channeling stone
    const hasChannelingStone = character.channelingStone && character.channelingStone !== 'None';
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    
    // Text field styling based on device size
    const textFieldSx = {
        width: '100%',
        '& .MuiInputBase-root': {
            height: isMobile ? '40px' : '44px',
            backgroundColor: theme.palette.mode === 'dark' 
                ? 'rgba(30, 30, 30, 0.6)' 
                : 'rgba(255, 255, 255, 0.9)',
        },
        '& .MuiOutlinedInput-input': {
            padding: isMobile ? '6px 10px' : '10px 14px',
            fontSize: isMobile ? '0.9rem' : 'inherit',
        },
        '& .MuiInputLabel-root': {
            top: isMobile ? '-6px' : '-4px',
            fontSize: isMobile ? '12px' : '14px',
            transform: 'translate(10px, 16px) scale(1)',
        },
        '& .MuiInputLabel-shrink': {
            top: isMobile ? '2px' : '4px',
            transform: 'translate(14px, -6px) scale(0.75)',
        },
        marginBottom: isMobile ? '8px' : '10px',
        '& .MuiOutlinedInput-notchedOutline': {
            borderColor: theme.palette.mode === 'dark' 
                ? 'rgba(255, 255, 255, 0.2)' 
                : 'rgba(0, 0, 0, 0.2)',
        },
        '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: theme.palette.mode === 'dark' 
                ? 'rgba(255, 255, 255, 0.3)' 
                : 'rgba(0, 0, 0, 0.3)',
        },
    };
    
    // Guard against undefined words array
    if (!character.words) {
        return (
            <Box>
                <Typography variant={isMobile ? "subtitle1" : "h5"}>Words</Typography>
                <Typography color="text.secondary">No words available</Typography>
            </Box>
        );
    }

    // Ensure words array exists and has elements
    const words = Array.isArray(character.words) ? character.words : ["", "", ""];
    
    // Determine the number of columns based on screen size and word count
    let columns = 3;
    if (isMobile) {
        columns = 1;
    } else if (theme.breakpoints.values.md > window.innerWidth) {
        columns = 2;
    }

    return (
        <Box sx={{ 
            opacity: hasChannelingStone ? 1 : 0.5,
            position: 'relative',
            maxWidth: '100%',
            overflow: 'visible',
            padding: isMobile ? '8px 2px 0 2px' : '12px 0'
        }}
        className="character-words-container">
            <Typography variant={isMobile ? "subtitle1" : "h5"} sx={{ 
                display: 'flex', 
                alignItems: 'center',
                marginBottom: isMobile ? '10px' : '16px',
                fontSize: isMobile ? '1rem' : 'inherit',
                fontWeight: isMobile ? 500 : 'inherit'
            }}>
                {hasChannelingStone && (
                    <StoneColorCircle 
                        color={character.channelingStone || 'None'} 
                        size={isMobile ? 16 : 20} 
                        style={{ marginRight: '8px' }}
                    />
                )}
                Words
                {!hasChannelingStone && (
                    <Tooltip title="A channeling stone is required to use words. Select one in the Inventory tab.">
                        <Box component="span" sx={{ display: 'inline-flex', ml: 1 }}>
                            <FaInfoCircle size={isMobile ? 14 : 16} />
                        </Box>
                    </Tooltip>
                )}
            </Typography>
            
            <Box
                className={`words-grid ${isMobile ? 'mobile-words-grid' : ''}`}
                sx={{
                    display: isMobile ? 'flex' : 'grid',
                    flexDirection: isMobile ? 'column' : 'row',
                    gridTemplateColumns: !isMobile ? `repeat(${columns}, 1fr)` : undefined,
                    columnGap: isMobile ? '0' : '10px',
                    rowGap: isMobile ? '4px' : '8px',
                    maxHeight: 'none',
                    paddingRight: isMobile ? '0' : '8px',
                    paddingBottom: isMobile ? '10px' : '16px'
                }}
            >
                {words.map((word, index) => (
                    <Box key={index} mb={isMobile ? 1 : 1}>
                        <TextField
                            sx={textFieldSx}
                            label={word ? "" : `Word ${index + 1}`}
                            value={word || ""}
                            onChange={(e) => handleWordChange(index, e.target.value)}
                            variant="outlined"
                            fullWidth
                            disabled={!hasChannelingStone}
                            size={isMobile ? "small" : "medium"}
                            InputProps={{
                                sx: {
                                    borderRadius: '4px',
                                    '&.Mui-focused': {
                                        boxShadow: theme.palette.mode === 'dark' 
                                            ? '0 0 0 2px rgba(144, 202, 249, 0.5)' 
                                            : '0 0 0 2px rgba(33, 150, 243, 0.3)',
                                    }
                                }
                            }}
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
                    p: isMobile ? 1 : 2,
                    borderRadius: 2,
                    textAlign: 'center',
                    pointerEvents: 'none'
                }}>
                    <Typography variant={isMobile ? "body1" : "h6"}>
                        Channeling Stone Required
                    </Typography>
                    <Typography variant="body2" sx={{ fontSize: isMobile ? '0.7rem' : 'inherit' }}>
                        Select a stone in Inventory
                    </Typography>
                </Box>
            )}
        </Box>
    );
};

export default CharacterWords;
