import { useState } from "react";
import { Button, Box, Typography, IconButton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from "@mui/material";
import { Character, LevelStatKeys } from "../../types/Character";
import { SpeciesStatsData } from "../../types/speciesType";
import speciesData from '../../data/speciesStartStats.json';
import { FaPlus, FaMinus } from 'react-icons/fa';

const IncreaseStatsSection = ({
    character, 
    setCharacter
}: {
    character : Character, 
    setCharacter : React.Dispatch<React.SetStateAction<Character>>
}) => {
    const [statAmounts, setStatAmounts] = useState<{ [key in LevelStatKeys]: number }>({
        health: 1,
        stamina: 1,
        regeneration: 1,
        speed: 1,
        defense: 1,
        growthGain: 1,
        growth: 1,
    });
    const [setShowStatModifiers] = useState<boolean>(false);
    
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
            <TableRow key={stat}>
                <TableCell align="center">
                    <IconButton onClick={() => handleDecrease(stat)}>
                        <FaMinus />
                    </IconButton>
                </TableCell>
                <TableCell align="center">
                    <Typography variant="body1">{totalGain} {capitalizedStat}</Typography>
                </TableCell>
                <TableCell align="center">
                    <IconButton onClick={() => handleIncrease(stat)}>
                        <FaPlus />
                    </IconButton>
                </TableCell>
                <TableCell align="center">
                    <Button
                        onClick={() => handleSpend(stat)}
                        disabled={!canAfford}
                        variant="contained"
                        color={canAfford ? "primary" : "default"}
                    >
                        {totalCost} Growth
                    </Button>
                </TableCell>
            </TableRow>
        );
    }

    return (
        <Box sx={{ width: '600px' }}>
            <Typography variant="h4" align="center">Increase Stats Using Growth</Typography>
            <Typography variant="h6" align="center">Current Growth: {character.growth} | Growth Gain on Level up: {totalGrowthGain.toString()}</Typography>
            <TableContainer component={Paper}>
                <Table>
                    <TableBody>
                        {stats.map(renderStatModificationLine)}
                    </TableBody>
                </Table>
            </TableContainer>
        </Box>
    );
};    

export default IncreaseStatsSection;