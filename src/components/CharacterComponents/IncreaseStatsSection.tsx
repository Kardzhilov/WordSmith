import { useState } from "react";
import { Button, Box, Typography, IconButton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, useTheme, useMediaQuery, Divider } from "@mui/material";
import { Character, LevelStatKeys } from "../../types/Character";
import { SpeciesStatsData } from "../../types/speciesType";
import speciesData from '../../data/speciesStartStats.json';
import { FaPlus, FaMinus, FaTimes } from 'react-icons/fa';
import './IncreaseStatsSection.css'; // Import CSS file

interface IncreaseStatsSectionProps {
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
    onClose?: () => void; // Optional onClose function for the modal
}

const IncreaseStatsSection: React.FC<IncreaseStatsSectionProps> = ({
    character, 
    setCharacter,
    onClose
}) => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    
    const [statAmounts, setStatAmounts] = useState<{ [key in LevelStatKeys]: number }>({
        health: 1,
        stamina: 1,
        regeneration: 1,
        speed: 1,
        defense: 1,
        growthGain: 1,
        growth: 1,
    });
    
    const totalGrowthGain = character.growthGain + (character.modifiers?.levelStats?.growthGain?.amount ?? 0);
    const totalGrowth = character.growth + (character.modifiers?.levelStats?.growth?.amount ?? 0);
    // Stats to iterate over
    const stats = ["health", "stamina", "regeneration", "speed", "defense"] as LevelStatKeys[];

    const handleIncrease = (stat: LevelStatKeys) => {
        setStatAmounts(prev => ({
            ...prev,
            [stat]: prev[stat] + 1,
        }));
    };

    const handleDecrease = (stat: LevelStatKeys) => {
        setStatAmounts(prev => ({
            ...prev,
            [stat]: Math.max(1, prev[stat] - 1), // Ensure minimum value of 1
        }));
    };

    const handleSpend = (stat: LevelStatKeys) => {
        if (stat === "growthGain" || stat === "growth") return null;
        // Get species-specific stats and modifiers
        const speciesStats = (speciesData as SpeciesStatsData)[character.species]?.levelStats;
        const statCost = speciesStats?.[stat]?.cost || 0;
        const statModifier = character.modifiers?.levelStats?.[stat]?.cost || 0;
        const totalCost = (statCost + statModifier) * statAmounts[stat];
        const baseStatGain = speciesStats?.[stat]?.amount || 0;
        const modStatGain = character.modifiers?.levelStats?.[stat]?.amount || 0;
        const statGain = (baseStatGain + modStatGain) || 0;

        // Update character stats and growth
        setCharacter(prevCharacter => {
            const updatedCharacter = { ...prevCharacter };

            // Increment the stat by the total gain
            if (stat === "health") {
                updatedCharacter.maxHealth += statGain * statAmounts[stat];
                updatedCharacter.currentHealth = Math.min(updatedCharacter.currentHealth + statGain * statAmounts[stat], updatedCharacter.maxHealth);
            } else if (stat === "stamina") {
                updatedCharacter.maxStamina += statGain * statAmounts[stat];
                updatedCharacter.currentStamina = Math.min(updatedCharacter.currentStamina + statGain * statAmounts[stat], updatedCharacter.maxStamina);
            } else if (stat === "regeneration") {
                updatedCharacter.regenerationRate += statGain * statAmounts[stat];
            } else if (stat === "speed") {
                updatedCharacter.speed += statGain * statAmounts[stat];
            } else if (stat === "defense") {
                updatedCharacter.defense += statGain * statAmounts[stat];
            }

            // Deduct the growth points used
            updatedCharacter.growth -= totalCost;

            return updatedCharacter;
        });

        // Reset the stat amount for this stat
        setStatAmounts(prev => ({
            ...prev,
            [stat]: 1,
        }));
    };

    const handleLevelStatModifierChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const [ ,stat, val] = name.split(".") as [string, LevelStatKeys, string];
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            modifiers: {
                ...prevCharacter.modifiers,
                levelStats: {
                    ...prevCharacter.modifiers?.levelStats,
                    [stat]: {
                        ...prevCharacter.modifiers?.levelStats?.[stat],
                        [val]: parseInt(value)
                    }
                }
            }
        }));
    };

    const renderStatModificationLine = (stat: LevelStatKeys) => {
        if (stat === "growthGain" || stat === "growth") return null;
        // Get species-specific stats and modifiers
        const speciesStats = (speciesData as SpeciesStatsData)[character.species]?.levelStats;
        const statCost = speciesStats?.[stat]?.cost || 0;
        const statAmount = speciesStats?.[stat]?.amount || 0;

        const statModifier = character.modifiers?.levelStats?.[stat]?.cost || 0;
        const amountModifier = character.modifiers?.levelStats?.[stat]?.amount || 0;

        // Calculate total cost and gain
        const totalCost = (statCost + statModifier) * statAmounts[stat];
        const totalGain = (statAmount + amountModifier) * statAmounts[stat];

        // Check affordability
        const canAfford = character.growth >= totalCost;

        // Capitalize stat name
        const capitalizedStat = stat.charAt(0).toUpperCase() + stat.slice(1);

        return (
            <TableRow key={stat} sx={isMobile ? { height: '72px' } : {}}>
                <TableCell align="center" padding={isMobile ? "none" : "normal"} width={isMobile ? "22%" : "20%"}>
                    <IconButton 
                        onClick={() => handleDecrease(stat)}
                        size={isMobile ? "small" : "medium"}
                        sx={{ 
                            bgcolor: theme.palette.mode === 'dark' ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.05)'
                        }}
                    >
                        <FaMinus size={isMobile ? 14 : 16} />
                    </IconButton>
                </TableCell>
                <TableCell align="center" padding={isMobile ? "none" : "normal"} width={isMobile ? "28%" : "30%"}>
                    <Typography variant={isMobile ? "body2" : "body1"} sx={{ fontWeight: 500 }}>
                        {totalGain} {capitalizedStat}
                    </Typography>
                </TableCell>
                <TableCell align="center" padding={isMobile ? "none" : "normal"} width={isMobile ? "22%" : "20%"}>
                    <IconButton 
                        onClick={() => handleIncrease(stat)}
                        size={isMobile ? "small" : "medium"}
                        sx={{ 
                            bgcolor: theme.palette.mode === 'dark' ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.05)'
                        }}
                    >
                        <FaPlus size={isMobile ? 14 : 16} />
                    </IconButton>
                </TableCell>
                <TableCell align="center" padding={isMobile ? "none" : "normal"} width={isMobile ? "28%" : "30%"}>
                    <Button
                        onClick={() => handleSpend(stat)}
                        disabled={!canAfford}
                        variant="contained"
                        color={canAfford ? "primary" : "inherit"}
                        size={isMobile ? "small" : "medium"}
                        sx={{ 
                            fontSize: isMobile ? '0.85rem' : 'inherit',
                            py: isMobile ? 0.7 : 1
                        }}
                    >
                        {totalCost} Growth
                    </Button>
                </TableCell>
            </TableRow>
        );
    }

    return (
        <Box sx={{ 
            width: isMobile ? '100%' : '600px',
            maxWidth: '100%',
            maxHeight: isMobile ? '85vh' : 'auto',
            overflow: 'auto',
            position: 'relative'
        }}
        className="increase-stats-section">
            {onClose && (
                <IconButton 
                    onClick={onClose}
                    sx={{ 
                        position: 'absolute', 
                        top: isMobile ? 12 : 8, 
                        right: isMobile ? 12 : 8,
                        zIndex: 10,
                        bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
                        '&:hover': {
                            bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)',
                        }
                    }}
                    size={isMobile ? "medium" : "small"}
                >
                    <FaTimes size={isMobile ? 16 : 14} />
                </IconButton>
            )}
            
            <Typography 
                variant={isMobile ? "h5" : "h4"} 
                align="center"
                sx={{ mb: 1, pt: 2 }}
            >
                Increase Stats Using Growth
            </Typography>
            
            <Typography 
                variant={isMobile ? "subtitle1" : "h6"} 
                align="center"
                sx={{ mb: 2 }}
            >
                Current Growth: {character.growth} | Growth Gain: {totalGrowthGain.toString()}
            </Typography>
            
            <Divider sx={{ mb: 2 }} />
            
            {isMobile ? (
                <Table 
                    size="small"
                    className="increase-stats-table"
                    sx={{ tableLayout: 'fixed' }}
                >
                    <TableBody>
                        {stats.map(renderStatModificationLine)}
                    </TableBody>
                </Table>
            ) : (
                <TableContainer component={Paper}>
                    <Table 
                        size="medium"
                        className="increase-stats-table"
                        sx={{ tableLayout: 'fixed' }}
                    >
                        <TableHead>
                            <TableRow>
                                <TableCell align="center" width="20%">Decrease</TableCell>
                                <TableCell align="center" width="30%">Stat</TableCell>
                                <TableCell align="center" width="20%">Increase</TableCell>
                                <TableCell align="center" width="30%">Cost</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {stats.map(renderStatModificationLine)}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}
            
            {onClose && isMobile && (
                <Box sx={{ textAlign: 'center', mt: 3, mb: 2 }}>
                    <Button 
                        onClick={onClose}
                        variant="outlined"
                        size="medium"
                        sx={{ 
                            minWidth: '140px',
                            py: 1,
                            px: 3,
                            fontSize: '1rem',
                            borderRadius: '50px'
                        }}
                    >
                        Close
                    </Button>
                </Box>
            )}
            
            {character.growth === 0 && (
                <Typography 
                    variant="body2" 
                    align="center" 
                    color="text.secondary"
                    sx={{ mt: 2, mb: 1, fontStyle: 'italic' }}
                >
                    Gain more XP to level up and earn growth points
                </Typography>
            )}
        </Box>
    );
};    

export default IncreaseStatsSection;