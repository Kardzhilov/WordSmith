import React, { useState, useEffect } from 'react';
import { TextField, Modal, Box, Button, useTheme, useMediaQuery, Checkbox, FormControlLabel, Typography, Tooltip, LinearProgress } from '@mui/material';
import { FaTree } from 'react-icons/fa';
import { GiBoltSpellCast, GiCampfire } from 'react-icons/gi';
import { TbChartRadar } from 'react-icons/tb';
import CharacterStats from './CharacterStats.tsx';
import CharacterWords from './CharacterWords.tsx';
import IncreaseStatsSection from './IncreaseStatsSection.tsx';
import { Unstable_RadarChart as RadarChart } from '@mui/x-charts/RadarChart';
import { Character } from '../../types/Character';
import { FinalStats } from '../../utils/characterStatsUtils';
import levelingData from '../../data/leveling.json';
import './SubPageCharacter.css'; // Import CSS for mobile styling
import logger from '../../utils/logger';
import ReviewBanner from '../common/ReviewBanner';

// Helper function to calculate XP needed for a specific level
const getXpNeededForLevel = (level: number): number => {
    if (level < 1) level = 1;
    
    // Find the appropriate level range in leveling.json
    for (const levelEntry of levelingData.levels) {
        const range = levelEntry.levelRange;
        
        if (!range.includes('-') && !range.includes('+')) {
            // Single level (e.g., "1", "5", "10", "20")
            if (parseInt(range) === level) {
                return levelEntry.xp;
            }
        } else if (range.includes('-')) {
            // Range (e.g., "2-4", "6-9", "11-19")
            const [min, max] = range.split('-').map(n => parseInt(n));
            if (level >= min && level <= max) {
                return levelEntry.xp;
            }
        } else if (range.includes('+')) {
            // Open-ended range (e.g., "21+")
            const minLevel = parseInt(range.replace('+', ''));
            if (level >= minLevel) {
                return levelEntry.xp;
            }
        }
    }
    
    // Default fallback (should not reach here if leveling.json is complete)
    return 5;
};

// Helper function to calculate level progression from current state + additional XP
const calculateLevelProgression = (currentLevel: number, currentXp: number, additionalXp: number) => {
    let newLevel = currentLevel;
    let remainingXp = currentXp + additionalXp;
    
    while (true) {
        const xpNeededForThisLevel = getXpNeededForLevel(newLevel);
        if (remainingXp >= xpNeededForThisLevel) {
            newLevel += 1;
            remainingXp -= xpNeededForThisLevel;
        } else {
            break;
        }
    }
    
    return {
        newLevel,
        newXp: remainingXp,
        xpNeededForNext: getXpNeededForLevel(newLevel),
        progressPercent: (remainingXp / getXpNeededForLevel(newLevel)) * 100
    };
};

interface SubPageCharacterProps {
    character: Character;
    finalStats: FinalStats;
    handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
    handleWordChange: (index: number, value: string) => void;
    onOpenPassTimeModal: () => void;
}

const SubPageCharacter: React.FC<SubPageCharacterProps> = ({
    character,
    finalStats,
    handleChange,
    setCharacter,
    handleWordChange,
    onOpenPassTimeModal
}) => {
    const [showIncreaseStats, setShowIncreaseStats] = useState<boolean>(false);
    const [showRadarChart, setShowRadarChart] = useState<boolean>(false);
    const [pulseGrowth, setPulseGrowth] = useState<boolean>(false);
    const theme = useTheme();

    // State for XP Modal
    const [xpModalOpen, setXpModalOpen] = useState<boolean>(false);
    const [xpToAdd, setXpToAdd] = useState<string>("");
    
    // Calculate preview data when xpToAdd changes
    const previewData = React.useMemo(() => {
        const additionalXp = parseInt(xpToAdd) || 0;
        return calculateLevelProgression(
            character.level || 1,
            character.xp || 0,
            additionalXp
        );
    }, [xpToAdd, character.level, character.xp]);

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

    const handleOpenXpModal = () => {
        setXpToAdd(""); // Reset input when opening
        setXpModalOpen(true);
    };

    const handleCloseXpModal = () => {
        setXpModalOpen(false);
    };

    const handleAddXp = () => {
        if (!xpToAdd || isNaN(parseInt(xpToAdd)) || parseInt(xpToAdd) <= 0) {
            // Optionally, show an error message for invalid input
            logger.warn("Invalid XP amount entered.");
            return;
        }
        const currentXp = character.xp || 0;
        const totalNewXp = currentXp + parseInt(xpToAdd);

        // Simulate the event object that handleChange expects
        const syntheticEvent = {
            target: {
                name: 'xp',
                value: totalNewXp.toString(),
            },
        } as React.ChangeEvent<HTMLInputElement>; // Type assertion

        handleChange(syntheticEvent);
        handleCloseXpModal();
    };

    return (
        <div className="subpage-content">
            <ReviewBanner character={character} setCharacter={setCharacter} />
            <div 
                className="xp-field-container" 
                onClick={handleOpenXpModal} 
                style={{ 
                    cursor: 'pointer', 
                    textAlign: 'center', 
                    marginBottom: '24px', // Increased margin
                    padding: '8px', 
                    borderRadius: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between', // For spacing level numbers
                    gap: '8px' // Gap between elements
                }}
            >
                <Typography variant="h6" component="span" sx={{ minWidth: 'fit-content', textAlign: 'right', whiteSpace: 'nowrap', flexShrink: 0 }}>
                    lvl {character.level || 1}
                </Typography>
                <Box sx={{ flexGrow: 1, position: 'relative' }}>
                    <LinearProgress 
                        variant="determinate" 
                        value={(character.xp / (character.level < 4 ? 3 : 5)) * 100} 
                        sx={{
                            height: '24px',
                            borderRadius: '4px',
                            backgroundColor: theme.palette.mode === 'dark' ? 'grey.700' : 'grey.300',
                            '& .MuiLinearProgress-bar': {
                                backgroundColor: theme.palette.primary.main,
                            }
                        }}
                    />
                    <Typography 
                        variant="body2" 
                        component="div" 
                        sx={{
                            position: 'absolute',
                            width: '100%',
                            textAlign: 'center',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)',
                            color: theme.palette.getContrastText(
                                theme.palette.mode === 'dark' ? theme.palette.grey[700] : theme.palette.grey[300]
                            ),
                            fontWeight: 'bold'
                        }}
                    >
                        {character.xp} XP
                    </Typography>
                </Box>
                <Typography variant="h6" component="span" sx={{ minWidth: 'fit-content', textAlign: 'left', whiteSpace: 'nowrap', flexShrink: 0 }}>
                lvl {(character.level || 1) + 1}
                </Typography>
            </div>

            {/* XP Add Modal */}
            <Modal
                open={xpModalOpen}
                onClose={handleCloseXpModal}
                aria-labelledby="xp-add-modal-title"
                aria-describedby="xp-add-modal-description"
            >
                <Box sx={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: 400,
                    bgcolor: 'background.paper',
                    border: '2px solid var(--ws-border-strong)',
                    boxShadow: 24,
                    p: 4,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2
                }}>
                    <Typography id="xp-add-modal-title" variant="h6" component="h2">
                        Add XP
                    </Typography>
                    {/* Preview Section */}
                    {previewData && (
                        <Box sx={{ mt: 2, p: 2, borderRadius: 1 }}>
                            {/* Level Progression */}
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 2 }}>
                                <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                                    Level {character.level || 1}
                                </Typography>
                                <Typography variant="body1" sx={{ mx: 1 }}>
                                    →
                                </Typography>
                                <Typography variant="body1" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                                    Level {previewData.newLevel}
                                </Typography>
                            </Box>
                            
                            {/* Mini XP Progress Bar */}
                            <Box sx={{ mb: 1 }}>
                                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                                    Progress to Next Level:
                                </Typography>
                                <Box sx={{ position: 'relative' }}>
                                    <LinearProgress 
                                        variant="determinate" 
                                        value={previewData.progressPercent} 
                                        sx={{
                                            height: '20px',
                                            borderRadius: '4px',
                                            backgroundColor: theme.palette.mode === 'dark' ? 'grey.700' : 'grey.300',
                                            '& .MuiLinearProgress-bar': {
                                                backgroundColor: theme.palette.primary.main,
                                            }
                                        }}
                                    />
                                    <Typography 
                                        variant="body2" 
                                        component="div" 
                                        sx={{
                                            position: 'absolute',
                                            width: '100%',
                                            textAlign: 'center',
                                            top: '50%',
                                            left: '50%',
                                            transform: 'translate(-50%, -50%)',
                                            color: theme.palette.getContrastText(theme.palette.primary.main),
                                            fontWeight: 'bold',
                                            fontSize: '0.75rem'
                                        }}
                                    >
                                        {previewData.newXp} / {previewData.xpNeededForNext} XP
                                    </Typography>
                                </Box>
                            </Box>
                        </Box>
                    )}
                    <TextField
                        type="number"
                        label="XP to Add"
                        value={xpToAdd}
                        onChange={(e) => setXpToAdd(e.target.value)}
                        variant="outlined"
                        fullWidth
                        autoFocus
                    />
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 2 }}>
                        <Button onClick={handleCloseXpModal} variant="outlined">Cancel</Button>
                        <Button onClick={handleAddXp} variant="contained">Submit</Button>
                    </Box>
                </Box>
            </Modal>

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
                            backgroundColor: theme.palette.mode === 'dark' ? 'var(--ws-bg-elevated)' : 'var(--ws-bg-elevated)',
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
                                                        ? 'var(--ws-surface-active)' 
                                                        : 'var(--ws-surface-active)'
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
                <Button 
                    variant="contained" 
                    onClick={onOpenPassTimeModal} 
                    startIcon={<GiCampfire />}
                    size={isMobile ? 'small' : 'medium'}
                    sx={{
                        fontSize: isMobile ? '0.75rem' : 'inherit',
                        padding: isMobile ? '6px 10px' : 'auto',
                        ml: 1
                    }}
                >
                    Pass Time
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
                    bgcolor: 'var(--ws-modal-bg)',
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
                    width: isMobile ? '95%' : 700, 
                    maxWidth: '100vw',
                    bgcolor: 'var(--ws-modal-bg)',
                    p: 2, 
                    borderRadius: 2,
                    boxShadow: 24
                }}>
                    <div className="stats-container character-radar-chart">
                        <h3>Character Stats</h3>
                        <Typography id="radar-chart-modal-title" variant="h6" component="h2" sx={{ mb: 2 }}>
                            Character Stats Radar
                        </Typography>
                        {character && (
                            <RadarChart
                                height={isMobile ? 300 : 400} // Adjust height for mobile
                                series={[
                                    {
                                        label: character.name || 'Stats',
                                        data: [
                                            character.maxHealth || 0,
                                            character.defense || 0,
                                            character.regenerationRate || 0,
                                            character.maxStamina || 0,
                                            character.speed || 0,
                                        ],
                                    },
                                ]}
                                radar={{
                                    metrics: [
                                        { name: 'Health', max: 200 },
                                        { name: 'Defense', max: 30 },
                                        { name: 'Regeneration', max: 20 },
                                        { name: 'Stamina', max: 200 },
                                        { name: 'Speed', max: 30 },
                                    ],
                                }}
                            />
                        )}
                        <Button onClick={handleCloseRadarChart} sx={{ mt: 2 }}>Close</Button>
                    </div>
                </Box>
            </Modal>
        </div>
    );
};

export default SubPageCharacter;