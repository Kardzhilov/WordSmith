import React, { useState, useEffect } from 'react';
import { Character } from '../../types/Character';
import { Accordion, AccordionSummary, AccordionDetails, Button, TextField, Paper, Box, Table, TableBody, TableRow, TableCell, Typography, Tooltip, useTheme, useMediaQuery } from '@mui/material';
import { FaRunning, FaHeart, FaArrowCircleDown, } from 'react-icons/fa';
import { GiHealing, GiCheckedShield, } from 'react-icons/gi';
import { BsFillLightningFill, } from 'react-icons/bs';
import Statusbar from './StatusBar';
import './CharacterStats.css';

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
    usedNonFreeAction?: boolean;
    setUsedNonFreeAction?: React.Dispatch<React.SetStateAction<boolean>>;
    usedContinuedCatchBreath?: boolean;
    setUsedContinuedCatchBreath?: React.Dispatch<React.SetStateAction<boolean>>;
};


const CharacterStats = ({ 
    character, 
    finalStats, 
    setCharacter, 
    usedNonFreeAction = false, 
    setUsedNonFreeAction,
    usedContinuedCatchBreath = false,
    setUsedContinuedCatchBreath
}: CharacterStatsProps) => {
    const [healthChangeAmount, setHealthChangeAmount] = useState<string>("");
    const [staminaChangeAmount, setStaminaChangeAmount] = useState<string>("");
    const [catchBreathUsed, setCatchBreathUsed] = useState<boolean>(false);
    const [displayStats, setDisplayStats] = useState(finalStats);
    const [statColors, setStatColors] = useState({
        defense: 'inherit',
        regenerationRate: 'inherit',
        speed: 'inherit'
    });
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- displayStats is read for animation delta; adding it would cause infinite loop since the effect sets displayStats
    }, [finalStats]);

    const handleHealthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setHealthChangeAmount(e.target.value);
    };

    const handleHeal = () => {
        const amount = parseInt(healthChangeAmount) || 0;
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            currentHealth: Math.min(prevCharacter.currentHealth + amount, finalStats.maxHealth)
        }));
        setHealthChangeAmount("");
    };

    const handleDamage = () => {
        const amount = parseInt(healthChangeAmount) || 0;
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            currentHealth: Math.max(prevCharacter.currentHealth - amount, 0)
        }));
        setHealthChangeAmount("");
    };

    const handleStaminaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setStaminaChangeAmount(e.target.value);
    };

    const handleSpend = () => {
        const amount = parseInt(staminaChangeAmount) || 0;
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            currentStamina: Math.max(prevCharacter.currentStamina - amount, 0)
        }));
        setStaminaChangeAmount("");
    };

    const handleGain = () => {
        const amount = parseInt(staminaChangeAmount) || 0;
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            currentStamina: Math.min(prevCharacter.currentStamina + amount, finalStats.maxStamina)
        }));
        setStaminaChangeAmount("");
    };

    const handleCatchBreath = () => {
        if (usedNonFreeAction || usedContinuedCatchBreath) return;
        
        const restoreAmount = Math.max(Math.ceil(finalStats.maxStamina / 4), 3);
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            currentStamina: Math.min(prevCharacter.currentStamina + restoreAmount, finalStats.maxStamina)
        }));
        setCatchBreathUsed(true);
        
        if (setUsedNonFreeAction) {
            setUsedNonFreeAction(true);
        }
    };

    const handleContinuedCatchBreath = () => {
        if (catchBreathUsed && !usedNonFreeAction) {
            const restoreAmount = Math.max(Math.ceil(finalStats.maxStamina / 2), 5);
            setCharacter(prevCharacter => ({
                ...prevCharacter,
                currentStamina: Math.min(prevCharacter.currentStamina + restoreAmount, finalStats.maxStamina)
            }));
            setCatchBreathUsed(false);
            
            if (setUsedContinuedCatchBreath) {
                setUsedContinuedCatchBreath(true);
            }
        }
    };

    const cellSx = { borderBottom: 'none', padding: isMobile ? '2px 4px' : '4px 8px' };
    const typographySx = { 
        textAlign: 'center', 
        paddingBottom: '5px', 
        marginTop: '-10px',
        fontSize: isMobile ? '1rem' : 'inherit' 
    };
    const paperSx = { 
        textAlign: 'center', 
        padding: isMobile ? 1 : 2,
        margin: isMobile ? '4px 0' : '8px 0'
    };
    const accordionDetailsSx = { 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        paddingTop: '0', 
        marginTop: '-10px',
        width: '100%' 
    };

    return (
        <div className={`stats-item character-stats ${isMobile ? 'mobile-stats' : ''}`}>
            <Table sx={{ borderCollapse: 'collapse', width: '100%' }}>
                <TableBody>
                    <TableRow>
                        <TableCell sx={cellSx}>
                            <Accordion>
                                <AccordionSummary
                                    expandIcon={
                                        <Tooltip title="Adjust Health">
                                            <div>
                                                <FaArrowCircleDown />
                                            </div>
                                        </Tooltip>
                                    }>
                                    <div style={{ width: '100%' }}>
                                        <Typography variant={isMobile ? "subtitle1" : "h6"} sx={typographySx}><FaHeart />  Health</Typography>
                                        <Statusbar type="health" current={character.currentHealth} max={finalStats.maxHealth} />
                                    </div>
                                </AccordionSummary>
                                <AccordionDetails sx={accordionDetailsSx}>
                                    <Box className="health-input-container">
                                        <Box className={`button-input-button-container ${isMobile ? 'mobile-control-buttons' : ''}`}>
                                            <Button 
                                                variant="contained" 
                                                onClick={handleHeal}
                                                size={isMobile ? "small" : "medium"}
                                            >
                                                Heal
                                            </Button>
                                            <TextField
                                                type="number"
                                                value={healthChangeAmount}
                                                onChange={handleHealthChange}
                                                placeholder="Amount"
                                                variant="standard"
                                                size="small"
                                                sx={{ 
                                                    margin: isMobile ? '0 4px' : '0 10px',
                                                    width: isMobile ? '80px' : 'auto' 
                                                }}
                                            />
                                            <Button 
                                                variant="contained" 
                                                onClick={handleDamage}
                                                size={isMobile ? "small" : "medium"}
                                            >
                                                Damage
                                            </Button>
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
                                        <Typography variant={isMobile ? "subtitle1" : "h6"} sx={typographySx}><BsFillLightningFill />  Stamina</Typography>
                                        <Statusbar type="stamina" current={character.currentStamina} max={finalStats.maxStamina} />
                                    </div>
                                </AccordionSummary>
                                <AccordionDetails sx={accordionDetailsSx}>
                                    <Box className="stamina-input-container">
                                        <Box className={`breath-buttons ${isMobile ? 'mobile-breath-buttons' : ''}`}>
                                            <Button 
                                                variant="contained" 
                                                onClick={handleCatchBreath}
                                                size={isMobile ? "small" : "medium"}
                                                sx={{ mb: isMobile ? 1 : 2 }}
                                                disabled={usedNonFreeAction || usedContinuedCatchBreath}
                                            >
                                                Catch breath
                                            </Button>
                                            <Button 
                                                variant="contained" 
                                                onClick={handleContinuedCatchBreath} 
                                                disabled={!catchBreathUsed || usedNonFreeAction}
                                                size={isMobile ? "small" : "medium"}
                                                sx={{ mb: isMobile ? 1 : 2 }}
                                            >
                                                Continue breath
                                            </Button>
                                        </Box>
                                        <Box className={`button-input-button-container ${isMobile ? 'mobile-control-buttons' : ''}`}>
                                            <Button 
                                                variant="contained" 
                                                onClick={handleSpend}
                                                size={isMobile ? "small" : "medium"}
                                            >
                                                Spend
                                            </Button>
                                            <TextField
                                                type="number"
                                                value={staminaChangeAmount}
                                                onChange={handleStaminaChange}
                                                placeholder="Amount"
                                                variant="standard"
                                                size="small"
                                                sx={{ 
                                                    margin: isMobile ? '0 4px' : '0 10px',
                                                    width: isMobile ? '60px' : 'auto' 
                                                }}
                                            />
                                            <Button 
                                                variant="contained" 
                                                onClick={handleGain}
                                                size={isMobile ? "small" : "medium"}
                                            >
                                                Gain
                                            </Button>
                                        </Box>
                                    </Box>
                                </AccordionDetails>
                            </Accordion>
                        </TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell sx={cellSx}>
                            <Tooltip
                                title="Defense reduces incoming damage. Base = 10 + Coordination + worn armour bonuses + active modifiers."
                                arrow
                                enterDelay={400}
                            >
                                <Paper elevation={2} sx={paperSx}>
                                    <Typography variant={isMobile ? "subtitle1" : "h6"}>
                                        <GiCheckedShield /> Defense: <span style={{ color: statColors.defense }}>{Math.round(displayStats.defense)}</span>
                                    </Typography>
                                </Paper>
                            </Tooltip>
                        </TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell sx={cellSx}>
                            <Tooltip
                                title="Regeneration restores Health between encounters. Derived from Strength, species traits, and any active modifiers."
                                arrow
                                enterDelay={400}
                            >
                                <Paper elevation={2} sx={paperSx}>
                                    <Typography variant={isMobile ? "subtitle1" : "h6"}>
                                        <GiHealing /> Regen: <span style={{ color: statColors.regenerationRate }}>{Math.round(displayStats.regenerationRate)}</span>
                                    </Typography>
                                </Paper>
                            </Tooltip>
                        </TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell sx={cellSx}>
                            <Tooltip
                                title="Speed determines how far you can move per action. Base = species movement + Coordination bonuses + active modifiers."
                                arrow
                                enterDelay={400}
                            >
                                <Paper elevation={2} sx={paperSx}>
                                    <Typography variant={isMobile ? "subtitle1" : "h6"}>
                                        <FaRunning /> Speed: <span style={{ color: statColors.speed }}>{Math.round(displayStats.speed)}</span>
                                    </Typography>
                                </Paper>
                            </Tooltip>
                        </TableCell>
                    </TableRow>
                </TableBody>
            </Table>
        </div>
    );
};

export default CharacterStats;