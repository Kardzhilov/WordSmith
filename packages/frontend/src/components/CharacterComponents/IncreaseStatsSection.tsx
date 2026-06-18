import { useState, useEffect } from "react";
import { Button, Box, Typography, IconButton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, useTheme, useMediaQuery, Divider, Modal } from "@mui/material";
import { Character, LevelStatKeys } from "../../types/Character";
import { FaTimes, FaPlus, FaMinus } from "react-icons/fa";
import speciesData from "../../data/speciesStartStats.json";
import { SpeciesStatsData } from "../../types/speciesType";
import { recordGrowthSpend } from "../../services/levelEvents";
import "./IncreaseStatsSection.css";
import logger from '../../utils/logger';

interface IncreaseStatsSectionProps {
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
    onClose?: () => void; // Optional onClose function for the modal
}

const spendableStats: Extract<LevelStatKeys, "health" | "stamina" | "regeneration" | "speed" | "defense">[] = ["health", "stamina", "regeneration", "speed", "defense"];

const IncreaseStatsSection = ({ character, setCharacter, onClose }: IncreaseStatsSectionProps) => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    
    const initialPendingIncrements: Record<LevelStatKeys, number> = {
        health: 0,
        stamina: 0,
        regeneration: 0,
        speed: 0,
        defense: 0,
        growth: 0,
        growthGain: 0,
    };
    const [pendingIncrements, setPendingIncrements] = useState<Record<LevelStatKeys, number>>(initialPendingIncrements);

    const [totalPendingCost, setTotalPendingCost] = useState<number>(0);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState<boolean>(false);
    
    const speciesStatsData = speciesData as SpeciesStatsData;

    type SpendableStat = Extract<LevelStatKeys, "health" | "stamina" | "regeneration" | "speed" | "defense">;

    const spendableStatToCharPropMap: Record<SpendableStat, keyof Character> = {
        health: 'maxHealth',
        stamina: 'maxStamina',
        regeneration: 'regenerationRate',
        speed: 'speed',
        defense: 'defense',
    };
    const spendableStatToDisplayMap: Record<SpendableStat, string> = {
        health: "Health",
        stamina: "Stamina",
        regeneration: "Regeneration",
        speed: "Speed",
        defense: "Defense"
    };

    useEffect(() => {
        let currentTotalCost = 0;
        spendableStats.forEach(stat => {
            if (pendingIncrements[stat] > 0) {
                const speciesLevelStats = speciesStatsData[character.species]?.levelStats;
                const baseCost = speciesLevelStats?.[stat]?.cost || 0;
                const modifierCost = character.modifiers?.levelStats?.[stat]?.cost || 0;
                currentTotalCost += (baseCost + modifierCost) * pendingIncrements[stat];
            }
        });
        setTotalPendingCost(currentTotalCost);
    }, [pendingIncrements, character.species, character.modifiers, speciesStatsData]);
    
    const handleIncrementChange = (stat: SpendableStat, change: number) => {
        const currentIncrements = pendingIncrements[stat] || 0;
        const newIncrements = Math.max(0, currentIncrements + change);

        const speciesLevelStats = speciesStatsData[character.species]?.levelStats;
        const baseCost = speciesLevelStats?.[stat]?.cost || 0;
        const modifierCost = character.modifiers?.levelStats?.[stat]?.cost || 0;
        const costPerIncrement = baseCost + modifierCost;

        if (change > 0) {
            if (character.growth >= totalPendingCost + costPerIncrement) {
                setPendingIncrements(prev => ({ ...prev, [stat]: newIncrements }));
            } else {
                logger.debug("Not enough growth for this increase.");
            }
        } else {
            setPendingIncrements(prev => ({ ...prev, [stat]: newIncrements }));
        }
    };

    const handleApplyAllChanges = () => {
        if (character.growth < totalPendingCost) {
            logger.error("Not enough growth points!");
            return;
        }

        // Compute the new character outside setState so we can capture before/
        // after for the recorder without StrictMode double-invoking the updater.
        const updatedCharacter = JSON.parse(JSON.stringify(character)) as Character;

        spendableStats.forEach(stat => {
            if (pendingIncrements[stat] > 0) {
                const speciesLevelStats = speciesStatsData[updatedCharacter.species]?.levelStats;
                const baseGain = speciesLevelStats?.[stat]?.amount || 0;
                const modifierGain = updatedCharacter.modifiers?.levelStats?.[stat]?.amount || 0;
                const gainPerIncrement = baseGain + modifierGain;
                const totalGainForStat = gainPerIncrement * pendingIncrements[stat];

                const charPropKey = spendableStatToCharPropMap[stat];

                if (charPropKey) {
                    (updatedCharacter[charPropKey] as number) += totalGainForStat;
                    if (stat === "health") {
                        updatedCharacter.currentHealth += totalGainForStat;
                    }
                    if (stat === "stamina") {
                        updatedCharacter.currentStamina += totalGainForStat;
                    }
                }
            }
        });

        updatedCharacter.growth -= totalPendingCost;

        setCharacter(updatedCharacter);

        if (totalPendingCost > 0) {
            void recordGrowthSpend(character, updatedCharacter).catch((err: unknown) => {
                logger.error('Failed to record growth-spend event:', err);
            });
        }

        setPendingIncrements(initialPendingIncrements);
        setIsConfirmModalOpen(false);
        if (onClose) onClose();
    };
    
    const getStatCurrentValue = (stat: SpendableStat): number => {
        const charPropKey = spendableStatToCharPropMap[stat];
        return charPropKey ? (character[charPropKey] as number) : 0;
    };

    const getProjectedStatValue = (stat: SpendableStat): number => {
        const currentValue = getStatCurrentValue(stat);
        const speciesLevelStats = speciesStatsData[character.species]?.levelStats;
        const baseGain = speciesLevelStats?.[stat]?.amount || 0;
        const modifierGain = character.modifiers?.levelStats?.[stat]?.amount || 0;
        const gainPerIncrement = baseGain + modifierGain;
        return currentValue + (gainPerIncrement * (pendingIncrements[stat] || 0));
    };

    const renderStatModificationLine = (stat: SpendableStat) => {
        const speciesLevelStats = speciesStatsData[character.species]?.levelStats;
        const baseCost = speciesLevelStats?.[stat]?.cost || 0;
        const modifierCost = character.modifiers?.levelStats?.[stat]?.cost || 0;
        const costPerIncrement = baseCost + modifierCost;
        
        const displayName = spendableStatToDisplayMap[stat] || stat;

        return (
            <TableRow key={stat} sx={isMobile ? { height: 'auto', py: 1 } : {}}>
                <TableCell sx={{ fontWeight: 500, py: isMobile ? 1 : 2 }} width={isMobile ? "35%" : "30%"}>
                    {displayName}
                </TableCell>
                <TableCell align="center" sx={{ py: isMobile ? 1 : 2 }} width={isMobile ? "35%" : "40%"}>
                    <Typography variant="body2" component="span">
                        {getStatCurrentValue(stat)}
                    </Typography>
                    <Typography variant="body2" component="span" sx={{ mx: 0.5 }}>→</Typography>
                    <Typography variant="body2" component="span" sx={{ fontWeight: (pendingIncrements[stat] || 0) > 0 ? 'bold' : 'normal' }}>
                        {getProjectedStatValue(stat)}
                    </Typography>
                </TableCell>
                <TableCell align="right" sx={{ py: isMobile ? 1 : 2 }} width={isMobile ? "30%" : "30%"}>
                    <IconButton 
                        onClick={() => handleIncrementChange(stat, -1)}
                        size={isMobile ? "small" : "medium"}
                        disabled={(pendingIncrements[stat] || 0) === 0}
                        sx={{ mr: 0.5 }}
                    >
                        <FaMinus size={isMobile ? 14 : 16} />
                    </IconButton>
                    <IconButton 
                        onClick={() => handleIncrementChange(stat, 1)}
                        size={isMobile ? "small" : "medium"}
                        disabled={character.growth < totalPendingCost + costPerIncrement}
                    >
                        <FaPlus size={isMobile ? 14 : 16} />
                    </IconButton>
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
                        bgcolor: 'var(--ws-surface-hover)',
                        '&:hover': {
                            bgcolor: 'var(--ws-surface-active)',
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
                sx={{ mb: 1 }}
            >
                Current Growth: {character.growth}
            </Typography>
            <Typography variant="body1" align="center" color={totalPendingCost > character.growth ? "error" : "text.secondary"} sx={{ mb: 2, fontWeight: 'bold' }}>
                Pending Growth Cost: {totalPendingCost}
            </Typography>
            
            <Divider sx={{ mb: 2 }} />
            
            <TableContainer component={isMobile ? Box : Paper} sx={isMobile ? {} : {mb:2}}>
                <Table size={isMobile ? "small" : "medium"} className="increase-stats-table" sx={{ tableLayout: 'fixed' }}>
                    {!isMobile && (
                        <TableHead>
                            <TableRow>
                                <TableCell width="30%">Stat</TableCell>
                                <TableCell align="center" width="40%">Value (Current → New)</TableCell>
                                <TableCell align="right" width="30%">Adjust</TableCell>
                            </TableRow>
                        </TableHead>
                    )}
                    <TableBody>
                        {spendableStats.map(renderStatModificationLine)}
                    </TableBody>
                </Table>
            </TableContainer>
            
            <Box sx={{ textAlign: 'center', mt: 2, mb: 1, px: 2 }}>
                <Button
                    onClick={() => setIsConfirmModalOpen(true)}
                    disabled={totalPendingCost === 0 || totalPendingCost > character.growth}
                    variant="contained"
                    fullWidth={isMobile}
                    size="large"
                    sx={!isMobile ? {minWidth: '200px', py:1.5, fontSize:'1.1rem'} : {py:1.5, fontSize:'1rem'}}
                >
                    Review & Apply Changes
                </Button>
            </Box>

            <Modal
                open={isConfirmModalOpen}
                onClose={() => setIsConfirmModalOpen(false)}
                aria-labelledby="confirm-stat-increase-title"
            >
                <Box sx={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: isMobile ? '90vw' : 450,
                    maxWidth: '500px',
                    bgcolor: 'background.paper',
                    border: '2px solid var(--ws-border-strong)',
                    boxShadow: 24,
                    p: isMobile ? 2 : 3,
                    borderRadius: 2
                }}>
                    <Typography id="confirm-stat-increase-title" variant="h6" component="h2" gutterBottom>
                        Confirm Stat Increases
                    </Typography>
                    <Typography variant="body1" sx={{mb:1}}>
                        You are about to spend <strong>{totalPendingCost}</strong> Growth.
                    </Typography>
                    <Box sx={{mb:2}}>
                        {spendableStats.filter(stat => (pendingIncrements[stat] || 0) > 0).map(stat => (
                            <Typography key={stat} variant="body2">
                                {spendableStatToDisplayMap[stat] || stat}: {getStatCurrentValue(stat)} → <strong>{getProjectedStatValue(stat)}</strong>
                            </Typography>
                        ))}
                    </Box>
                    <Divider sx={{my:2}}/>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 2 }}>
                        <Button variant="outlined" onClick={() => setIsConfirmModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button variant="contained" onClick={handleApplyAllChanges} color="primary">
                            Confirm & Spend Growth
                        </Button>
                    </Box>
                </Box>
            </Modal>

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