import React, { useState, useEffect } from 'react';
import { TextField, Modal, Box, Button, useTheme, useMediaQuery } from '@mui/material';
import { FaTree } from 'react-icons/fa';
import { TbChartRadar } from 'react-icons/tb';
import CharacterStats from './CharacterStats.tsx';
import CharacterWords from './CharacterWords.tsx';
import IncreaseStatsSection from './IncreaseStatsSection.tsx';
import RadarChart from '../RadarChart';
import { Character } from '../../types/Character';
import './SubPageCharacter.css'; // Import CSS for mobile styling
import { createRadarChartData } from '../../services/radarChartService';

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
    const [pulseGrowth, setPulseGrowth] = useState<boolean>(false);
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

    // Add effect to pulse the Growth button when there are growth points to spend
    useEffect(() => {
        if (character.growth > 0) {
            const interval = setInterval(() => {
                setPulseGrowth(prev => !prev);
            }, 2000);
            return () => clearInterval(interval);
        } else {
            setPulseGrowth(false);
        }
    }, [character.growth]);

    const handleCloseIncreaseStats = () => {
        setShowIncreaseStats(false);
    };

    const handleCloseRadarChart = () => {
        setShowRadarChart(false);
    };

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
            
            <div className="flex-container">
                <Button 
                    variant="contained" 
                    onClick={() => setShowIncreaseStats(true)} 
                    startIcon={<FaTree />}
                    size={isMobile ? 'small' : 'medium'}
                    className={character.growth > 0 ? 'growth-button-highlight' : ''}
                    sx={{
                        backgroundColor: character.growth !== 0 
                            ? (pulseGrowth ? 'success.dark' : 'success.main') 
                            : 'default',
                        '&:hover': {
                            backgroundColor: character.growth !== 0 ? 'success.dark' : 'default',
                        },
                        fontSize: isMobile ? '0.75rem' : 'inherit',
                        padding: isMobile ? '6px 10px' : 'auto',
                        transition: 'background-color 0.5s ease',
                        position: 'relative'
                    }}
                >
                    {character.growth !== 0 ? `Growth (${character.growth})` : 'Stats'}
                    {character.growth > 0 && (
                        <span className="growth-button-glow" />
                    )}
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
            
            {/* Modal for IncreaseStatsSection */}
            <Modal
                open={showIncreaseStats}
                onClose={handleCloseIncreaseStats}
                aria-labelledby="increase-stats-modal"
                aria-describedby="use-growth-to-increase-stats"
            >
                <Box sx={{ 
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    bgcolor: theme.palette.mode === 'dark' ? '#1a1a1a' : 'background.paper',
                    boxShadow: 24,
                    p: isMobile ? 2 : 3,
                    borderRadius: 2,
                    width: isMobile ? 'calc(100% - 16px)' : 'auto',
                    maxWidth: '100vw',
                    maxHeight: '95vh',
                    overflow: 'auto'
                }}>
                    <IncreaseStatsSection 
                        character={character} 
                        setCharacter={setCharacter} 
                        onClose={handleCloseIncreaseStats}
                    />
                </Box>
            </Modal>
            
            {/* Modal for Radar Chart */}
            <Modal
                open={showRadarChart}
                onClose={handleCloseRadarChart}
            >
                <Box sx={{ 
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: isMobile ? '90%' : 700, 
                    bgcolor: theme.palette.mode === 'dark' ? '#1a1a1a' : 'background.paper',
                    p: 2, 
                    borderRadius: 2,
                    boxShadow: 24
                }}>
                    <div className="stats-container character-radar-chart">
                        <h3>Character Stats</h3>
                        <RadarChart 
                            data={createRadarChartData({ ...character, ...finalStats })} 
                        />
                    </div>
                </Box>
            </Modal>
        </div>
    );
};

export default SubPageCharacter;