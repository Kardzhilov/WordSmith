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
import './SubPageCharacter.css'; // Import CSS for mobile styling

interface SubPageCharacterProps {
    character: Character;
    finalStats: any;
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

    const xpToNextLevel = () => {
        if (!character || typeof character.level !== 'number' || typeof character.xp !== 'number') {
            return 0; // Should not happen with proper character data
        }
        const xpNeeded = character.level < 4 ? 3 : 5;
        return Math.max(0, xpNeeded - character.xp);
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
            console.warn("Invalid XP amount entered.");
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
                <Typography variant="h6" component="span" sx={{ minWidth: '20px', textAlign: 'right'}}>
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
                            color: theme.palette.getContrastText(theme.palette.primary.main),
                            fontWeight: 'bold'
                        }}
                    >
                        {character.xp} XP
                    </Typography>
                </Box>
                <Typography variant="h6" component="span" sx={{ minWidth: '20px', textAlign: 'left'}}>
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
                    width: 300,
                    bgcolor: 'background.paper',
                    border: '2px solid #000',
                    boxShadow: 24,
                    p: 4,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2
                }}>
                    <Typography id="xp-add-modal-title" variant="h6" component="h2">
                        Add XP
                    </Typography>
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
                                        // fill: true, // Optional: if you want the area filled
                                        // color: theme.palette.primary.main, // Optional: set a specific color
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
                                    // shape: 'circular', // Optional: for circular grid
                                    // startAngle: -30, // Optional: to rotate the chart
                                    // divisions: 5, // Optional: number of grid divisions
                                }}
                                // You can add more props like slotProps for tooltip customization if needed
                                // slotProps={{
                                //     tooltip: { trigger: 'axis' } // Example from MUI docs
                                // }}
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