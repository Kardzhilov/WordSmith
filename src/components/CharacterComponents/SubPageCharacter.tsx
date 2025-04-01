import React, { useState, useEffect } from 'react';
import { TextField, Modal, Box, Button, useTheme, useMediaQuery, Checkbox, FormControlLabel, Typography, Tooltip, Paper } from '@mui/material';
import { FaTree, FaBookOpen, FaStar } from 'react-icons/fa';
import { GiBoltSpellCast } from 'react-icons/gi';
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
    
    // Track interjection usage with state
    const [usedInterjections, setUsedInterjections] = useState<boolean[]>([]);
    
    // Reset interjections on component mount
    useEffect(() => {
        if (character.interjections && character.interjections > 0) {
            // Initialize all interjections as unused (false)
            setUsedInterjections(Array(character.interjections).fill(false));
        } else {
            setUsedInterjections([]);
        }
    }, [character.interjections]);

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
    
    // Handle interjection usage
    const handleInterjectionChange = (index: number, checked: boolean) => {
        const newUsedInterjections = [...usedInterjections];
        newUsedInterjections[index] = checked;
        setUsedInterjections(newUsedInterjections);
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
            
            {/* Interjections Section - new table-based implementation */}
            {character.interjections > 0 && (
                <div style={{ position: 'relative', width: 'auto', maxWidth: '600px', margin: '0 auto 20px auto' }}>
                    {/* Background icon - positioned outside the table */}
                    <div className="interjection-background-icon" style={{ 
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        fontSize: '0',
                        width: '80%',
                        height: '80%',
                        maxWidth: '150px',
                        maxHeight: '150px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: 0.05,
                        pointerEvents: 'none',
                        zIndex: 0
                    }}>
                        <GiBoltSpellCast style={{ width: '100%', height: '100%' }} />
                    </div>

                    {/* Table structure */}
                    <table 
                        style={{
                            backgroundColor: theme.palette.mode === 'dark' ? 'rgba(30, 30, 30, 0.8)' : 'rgba(250, 250, 250, 0.8)',
                            borderRadius: '8px',
                            padding: '0',
                            boxShadow: theme.shadows[2],
                            position: 'relative',
                            width: '100%',
                            border: 'none',
                            borderCollapse: 'collapse'
                        }}
                    >
                        <thead>
                            <tr>
                                <th colSpan={character.interjections > 1 ? 2 : 1} style={{ 
                                    textAlign: 'center', 
                                    padding: '16px 16px 8px 16px'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <GiBoltSpellCast style={{ marginRight: '8px', color: theme.palette.primary.main }} />
                                        <Typography variant="h6" component="span">
                                            Interjections
                                        </Typography>
                                        <Tooltip title="Interjections reset each gaming session">
                                            <Box component="span" sx={{ ml: 1, cursor: 'help', fontSize: '0.8rem', color: 'text.secondary' }}>
                                                (?)
                                            </Box>
                                        </Tooltip>
                                    </div>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                {usedInterjections.map((used, index) => (
                                    <td key={index} style={{ 
                                        padding: '8px 16px 16px 16px',
                                        textAlign: 'center',
                                        verticalAlign: 'top'
                                    }}>
                                        <FormControlLabel
                                            control={
                                                <Checkbox
                                                    checked={used}
                                                    onChange={(e) => handleInterjectionChange(index, e.target.checked)}
                                                    sx={{
                                                        color: theme.palette.primary.main,
                                                        '&.Mui-checked': {
                                                            color: theme.palette.primary.main,
                                                        },
                                                    }}
                                                />
                                            }
                                            label={`Interjection${index > 0 ? ` ${index + 1}` : ''}`}
                                            sx={{
                                                padding: '8px',
                                                border: '1px solid',
                                                borderColor: used ? 'transparent' : theme.palette.divider,
                                                borderRadius: '4px',
                                                backgroundColor: used 
                                                    ? theme.palette.mode === 'dark' 
                                                        ? 'rgba(20, 20, 20, 0.5)' 
                                                        : 'rgba(230, 230, 230, 0.5)'
                                                    : 'transparent',
                                                opacity: used ? 0.7 : 1,
                                                transition: 'all 0.2s ease',
                                            }}
                                        />
                                    </td>
                                ))}
                            </tr>
                        </tbody>
                    </table>
                </div>
            )}
            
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