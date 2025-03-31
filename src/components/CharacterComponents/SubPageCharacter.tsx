import React, { useState } from 'react';
import { TextField, Paper, Modal, Box, Button, useTheme, useMediaQuery } from '@mui/material';
import { FaTree } from 'react-icons/fa';
import { TbChartRadar } from 'react-icons/tb';
import CharacterStats from './CharacterStats';
import CharacterWords from './CharacterWords';
import IncreaseStatsSection from './IncreaseStatsSection';
import RadarChart from '../RadarChart';
import { Character } from '../../types/Character';
import './SubPageCharacter.css'; // Import CSS for mobile styling

interface SubPageCharacterProps {
    character: Character;
    finalStats: any;
    handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
    handleWordChange: (index: number, value: string) => void;
}

const SubPageCharacter: React.FC<SubPageCharacterProps> = ({
    character,
    finalStats,
    handleChange,
    setCharacter,
    handleWordChange
}) => {
    const [showIncreaseStats, setShowIncreaseStats] = useState<boolean>(false);
    const [showRadarChart, setShowRadarChart] = useState<boolean>(false);
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

    return (
        <div className="subpage-content">
            <div className="xp-field-container">
                <TextField
                    type="number"
                    label="XP"
                    name="xp"
                    value={character.xp}
                    onChange={handleChange}
                    variant="standard"
                    placeholder="XP"
                    sx={{ maxWidth: '100px' }}
                />
            </div>

            <div className={`table-centered ${isMobile ? 'mobile-tables' : ''}`}>
                <CharacterStats character={character} finalStats={finalStats} setCharacter={setCharacter} />
                <CharacterWords character={character} handleWordChange={handleWordChange} />
            </div>
            <Modal
                open={showRadarChart}
                onClose={() => setShowRadarChart(false)}
            >
                <Box sx={{ 
                    width: isMobile ? '90%' : 700, 
                    margin: 'auto', 
                    mt: isMobile ? '20%' : '10%', 
                    p: 2, 
                    backgroundColor: 'white', 
                    borderRadius: 8 
                }}>
                    <RadarChart character={{ ...character, ...finalStats }} />
                </Box>
            </Modal>

            <div className="flex-container">
                <Button 
                    variant="contained" 
                    onClick={() => setShowIncreaseStats(!showIncreaseStats)} 
                    startIcon={<FaTree />}
                    size={isMobile ? 'small' : 'medium'}
                    sx={{
                        backgroundColor: character.growth !== 0 ? 'success.main' : 'default',
                        '&:hover': {
                            backgroundColor: character.growth !== 0 ? 'info.dark' : 'default',
                        },
                        fontSize: isMobile ? '0.75rem' : 'inherit',
                        padding: isMobile ? '6px 10px' : 'auto'
                    }}
                >
                    {character.growth !== 0 ? `Growth (${character.growth})` : 'Stats'}
                </Button>
                <Button 
                    variant="contained" 
                    onClick={() => setShowRadarChart(true)} 
                    startIcon={<TbChartRadar />}
                    size={isMobile ? 'small' : 'medium'}
                    sx={{
                        fontSize: isMobile ? '0.75rem' : 'inherit',
                        padding: isMobile ? '6px 10px' : 'auto',
                        ml: 1
                    }}
                >
                    Chart
                </Button>
            </div>

            {showIncreaseStats && <IncreaseStatsSection character={character} setCharacter={setCharacter} />}
        </div>
    );
};

export default SubPageCharacter;