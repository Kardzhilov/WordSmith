import React, { useState, useEffect } from 'react';
import { Character } from '../../types/Character';
import { Accordion, AccordionSummary, AccordionDetails, Button, TextField, Paper, Box, Table, TableBody, TableRow, TableCell, Typography, Tooltip, colors } from '@mui/material';
import { FaRunning, FaHeart, FaArrowCircleDown, } from 'react-icons/fa';
import { GiHealing, GiCheckedShield, } from 'react-icons/gi';
import { BsFillLightningFill, } from 'react-icons/bs';
import Statusbar from './StatusBar';

type CharacterStatsProps = {
    character: Character;
    finalStats: {
        maxHealth: number;
        defense: number;
        regenerationRate: number;
        maxStamina: number;
        speed: number;
    };
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
};


const CharacterStats = ({ character, finalStats, setCharacter }: CharacterStatsProps) => {
    const [healthChangeAmount, setHealthChangeAmount] = useState<number>(0);
    const [staminaChangeAmount, setStaminaChangeAmount] = useState<number>(0);
    const [catchBreathUsed, setCatchBreathUsed] = useState<boolean>(false);
    const [displayStats, setDisplayStats] = useState(finalStats);
    const [statColors, setStatColors] = useState({
        defense: 'inherit',
        regenerationRate: 'inherit',
        speed: 'inherit'
    });

    useEffect(() => {
        const animateStatChange = (statName: keyof typeof finalStats, newValue: number) => {
            const statDifference = newValue - displayStats[statName];
            if (statDifference === 0) return; // Skip if there is no change

            const duration = 500; // Animation duration in milliseconds
            const frameRate = 60; // Frames per second
            const totalFrames = (duration / 1000) * frameRate;
            const increment = statDifference / totalFrames;
            const color = increment > 0 ? 'green' : 'red';

            setStatColors(prevColors => ({
                ...prevColors,
                [statName]: color
            }));

            let currentFrame = 0;
            const interval = setInterval(() => {
                currentFrame++;
                setDisplayStats(prevStats => ({
                    ...prevStats,
                    [statName]: prevStats[statName] + increment
                }));

                if (currentFrame >= totalFrames) {
                    clearInterval(interval);
                    setDisplayStats(prevStats => ({
                        ...prevStats,
                        [statName]: newValue
                    }));
                    setStatColors(prevColors => ({
                        ...prevColors,
                        [statName]: 'inherit'
                    }));
                }
            }, 1000 / frameRate);
        };

        animateStatChange('defense', finalStats.defense);
        animateStatChange('regenerationRate', finalStats.regenerationRate);
        animateStatChange('speed', finalStats.speed);
    }, [finalStats]);

    const handleHealthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { value } = e.target;
        setHealthChangeAmount(parseInt(value));
    };

    const handleHeal = () => {
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            currentHealth: Math.min(prevCharacter.currentHealth + healthChangeAmount, finalStats.maxHealth)
        }));
    };

    const handleDamage = () => {
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            currentHealth: Math.max(prevCharacter.currentHealth - healthChangeAmount, 0)
        }));
    };

    const handleStaminaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { value } = e.target;
        setStaminaChangeAmount(parseInt(value));
    };

    const handleSpend = () => {
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            currentStamina: Math.max(prevCharacter.currentStamina - staminaChangeAmount, 0)
        }));
    };

    const handleGain = () => {
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            currentStamina: Math.min(prevCharacter.currentStamina + staminaChangeAmount, finalStats.maxStamina)
        }));
    };

    const handleCatchBreath = () => {
        const restoreAmount = Math.max(Math.ceil(finalStats.maxStamina / 4), 3);
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            currentStamina: Math.min(prevCharacter.currentStamina + restoreAmount, finalStats.maxStamina)
        }));
        setCatchBreathUsed(true);
    };

    const handleContinuedCatchBreath = () => {
        if (catchBreathUsed) {
            const restoreAmount = Math.max(Math.ceil(finalStats.maxStamina / 2), 5);
            setCharacter(prevCharacter => ({
                ...prevCharacter,
                currentStamina: Math.min(prevCharacter.currentStamina + restoreAmount, finalStats.maxStamina)
            }));
            setCatchBreathUsed(false); // Reset the flag after using Continued Catch Your Breath
        }
    };

    const cellSx = { borderBottom: 'none', padding: '4px 8px' };
    const typographySx = { textAlign: 'center', paddingBottom: '5px', marginTop: '-10px' };
    const paperSx = { textAlign: 'center', padding: 2 };
    const accordionDetailsSx = { display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: '0', marginTop: '-10px' };
    const expandIconSx = {};

    return (
        <div className="stats-item character-stats">
            <Table sx={{ borderCollapse: 'collapse' }}>
                <TableBody>
                    <TableRow>
                        <TableCell sx={cellSx}>
                            <Accordion>
                                <AccordionSummary
                                    sx={expandIconSx}
                                    expandIcon={
                                        <Tooltip title="Adjust Health">
                                            <div>
                                                <FaArrowCircleDown />
                                            </div>
                                        </Tooltip>
                                    }>
                                    <div style={{ width: '100%' }}>
                                        <Typography variant="h6" sx={typographySx}><FaHeart />  Health</Typography>
                                        <Statusbar type="health" current={character.currentHealth} max={finalStats.maxHealth} />
                                    </div>
                                </AccordionSummary>
                                <AccordionDetails sx={accordionDetailsSx}>
                                    <Box className="health-input-container">
                                        <Box className="button-input-button-container">
                                            <Button variant="contained" onClick={handleHeal}>Heal</Button>
                                            <TextField
                                                type="number"
                                                value={healthChangeAmount}
                                                onChange={handleHealthChange}
                                                placeholder="Amount"
                                                variant="standard"
                                                size="small"
                                                sx={{ margin: '0 10px' }}
                                            />
                                            <Button variant="contained" onClick={handleDamage}>Damage</Button>
                                        </Box>
                                    </Box>
                                </AccordionDetails>
                            </Accordion>
                        </TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell sx={cellSx}>
                            <Accordion>
                                <AccordionSummary
                                    expandIcon={
                                        <Tooltip title="Adjust Stamina">
                                            <div>
                                                <FaArrowCircleDown />
                                            </div>
                                        </Tooltip>
                                    }>
                                    <div style={{ width: '100%' }}>
                                        <Typography variant="h6" sx={typographySx}><BsFillLightningFill />  Stamina</Typography>
                                        <Statusbar type="stamina" current={character.currentStamina} max={finalStats.maxStamina} />
                                    </div>
                                </AccordionSummary>
                                <AccordionDetails sx={accordionDetailsSx}>
                                    <Box className="stamina-input-container">
                                        <Button variant="contained" onClick={handleCatchBreath}>Catch your breath</Button>
                                        <Button variant="contained" onClick={handleContinuedCatchBreath} disabled={!catchBreathUsed}>Continued catch your breath</Button>
                                        <Box className="button-input-button-container">
                                            <Button variant="contained" onClick={handleSpend}>Spend</Button>
                                            <TextField
                                                type="number"
                                                value={staminaChangeAmount}
                                                onChange={handleStaminaChange}
                                                placeholder="Amount"
                                                variant="standard"
                                                size="small"
                                                sx={{ margin: '0 10px' }}
                                            />
                                            <Button variant="contained" onClick={handleGain}>Gain</Button>
                                        </Box>
                                    </Box>
                                </AccordionDetails>
                            </Accordion>
                        </TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell sx={cellSx}>
                            <Paper elevation={2} sx={paperSx}>
                                <Typography variant="h6">
                                    <GiCheckedShield /> Defense: <span style={{ color: statColors.defense }}>{Math.round(displayStats.defense)}</span>
                                </Typography>
                            </Paper>
                        </TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell sx={cellSx}>
                            <Paper elevation={2} sx={paperSx}>
                                <Typography variant="h6">
                                    <GiHealing /> Regeneration Rate: <span style={{ color: statColors.regenerationRate }}>{Math.round(displayStats.regenerationRate)}</span>
                                </Typography>
                            </Paper>
                        </TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell sx={cellSx}>
                            <Paper elevation={2} sx={paperSx}>
                                <Typography variant="h6">
                                    <FaRunning /> Speed: <span style={{ color: statColors.speed }}>{Math.round(displayStats.speed)}</span>
                                </Typography>
                            </Paper>
                        </TableCell>
                    </TableRow>
                </TableBody>
            </Table>
        </div>
    );
};

export default CharacterStats;