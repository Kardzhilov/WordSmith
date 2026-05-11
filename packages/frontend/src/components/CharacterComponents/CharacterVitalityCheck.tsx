import React, { useState, useEffect, useCallback } from 'react';
import { Box, Button, Modal, Typography, Fade, Tooltip } from '@mui/material';
import CasinoIcon from '@mui/icons-material/Casino';
import { BiSolidHappy } from 'react-icons/bi';
import { GiGrimReaper } from 'react-icons/gi';
import { PiEyesBold  } from "react-icons/pi";
import { Character } from '../../types/Character';
import type { DiceRollRequest, DiceRollResult } from '../../types/DiceRoll';
import DiceRollDialog from '../common/DiceRollDialog';
import DiceResultDialog from '../common/DiceResultDialog';

interface CharacterVitalityCheckProps {
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
}

const CharacterVitalityCheck = ({ character, setCharacter }: CharacterVitalityCheckProps) => {
    const [vitalityChecks, setVitalityChecks] = useState<{ passed: boolean }[]>(character.vitalityChecks || []);
    const [vitalityPasses, setVitalityPasses] = useState<number>(0);
    const [openModal, setOpenModal] = useState<boolean>(false);
    const [showResetButton, setShowResetButton] = useState<boolean>(false);
    const [expandBox, setExpandBox] = useState<boolean>(false);
    const [slideUp, setSlideUp] = useState<boolean>(false);
    const [rollRequest, setRollRequest] = useState<DiceRollRequest | null>(null);
    const [rollResult, setRollResult] = useState<DiceRollResult | null>(null);

    const regenRate = character.regenerationRate ?? 1;

    const handleVitalityCheck = useCallback((pass: boolean) => {
        if (vitalityChecks.length < 10) {
            const newCheck = { passed: pass };
            setVitalityChecks(prev => [...prev, newCheck]);
            setCharacter(prev => ({
                ...prev,
                vitalityChecks: [...(prev.vitalityChecks || []), newCheck]
            }));
            if (pass) {
                setVitalityPasses(prev => prev + 1);
            } else if (vitalityChecks.length === 9) {
                setOpenModal(true);
                setShowResetButton(false);
                setExpandBox(false);
                setSlideUp(false);
            }
        }
    }, [vitalityChecks.length, setCharacter]);

    const handleOpenVitalityRoll = useCallback(() => {
        setRollRequest({
            expression: '1d10',
            label: `Vitality Check (need ${regenRate} or lower)`,
        });
    }, [regenRate]);

    const handleVitalityRollResult = useCallback((result: DiceRollResult) => {
        setRollResult(result);
        // Auto-determine pass/fail: pass if roll <= regeneration rate
        const dieRoll = result.rolls[0] ?? result.total;
        const passed = dieRoll <= regenRate;
        handleVitalityCheck(passed);
    }, [regenRate, handleVitalityCheck]);

    useEffect(() => {
        if (vitalityPasses >= 3) {
            setCharacter(prev => ({
                ...prev,
                currentHealth: 1
            }));
            setVitalityPasses(0);
        }
    }, [vitalityPasses, setCharacter]);

    useEffect(() => {
        if (openModal) {
            const expandTimer = setTimeout(() => {
                setExpandBox(true);
                setSlideUp(true);
            }, 9000);
            const buttonTimer = setTimeout(() => {
                setShowResetButton(true);
            }, 10000);
            return () => {
                clearTimeout(expandTimer);
                clearTimeout(buttonTimer);
            };
        }
    }, [openModal]);

    const handleResetVitalityChecks = () => {
        setVitalityChecks([]);
        setVitalityPasses(0);
        setCharacter(prev => ({
            ...prev,
            vitalityChecks: []
        }));
        setOpenModal(false);
        setShowResetButton(false);
        setExpandBox(false);
        setSlideUp(false);
    };

    const handleCombatOver = () => {
        setCharacter(prev => ({
            ...prev,
            currentHealth: 1
        }));
        setVitalityPasses(0);
    };

    const handleDiedReset = () => {
        handleCombatOver();
        setVitalityChecks(prev => prev.slice(0, -1));
        setCharacter(prev => ({
            ...prev,
            vitalityChecks: prev.vitalityChecks?.slice(0, -1)
        }));
        setOpenModal(false);
        setShowResetButton(false);
        setExpandBox(false);
        setSlideUp(false);
    }

    const handleCloseModal = () => {
        setOpenModal(false);
        setShowResetButton(false);
        setExpandBox(false);
        setSlideUp(false);
    };

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', mt: 2, position: 'relative' }}>
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
                <BiSolidHappy size={24} />
                {Array.from({ length: 10 }, (_, index) => (
                    <Box
                        key={index}
                        sx={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            border: '2px solid black',
                            backgroundColor: index < vitalityChecks.length
                                ? vitalityChecks[index].passed ? 'green' : 'red'
                                : 'transparent',
                            opacity: index < vitalityChecks.length ? 1 : 0.5
                        }}
                    />
                ))}
                <GiGrimReaper size={24} />
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'center', gap: '8px', mt: 2 }}>
                <Button variant="contained" color="success" onClick={() => handleVitalityCheck(true)}>Pass</Button>
                <Button variant="contained" color="error" onClick={() => handleVitalityCheck(false)}>Fail</Button>
                <Tooltip title={`Roll d10 — pass on ${regenRate} or lower`}>
                    <Button
                        variant="contained"
                        color="info"
                        onClick={handleOpenVitalityRoll}
                        startIcon={<CasinoIcon />}
                        aria-label="Roll d10 vitality check"
                    >
                        Roll d10
                    </Button>
                </Tooltip>
                <Button variant="contained" onClick={handleResetVitalityChecks}>Reset</Button>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'center', gap: '8px', mt: 2 }}>
                <Button variant="contained" onClick={handleCombatOver}>Combat Over</Button>
            </Box>
            <Modal open={openModal} onClose={handleCloseModal}>
                <Box
                    sx={{ 
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        alignItems: 'center',
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)', 
                        transition: 'all 1s ease-in-out', 
                        width: expandBox ? 'auto' : 'auto', 
                        height: expandBox ? 'auto' : 'auto',
                        padding: expandBox ? '16px' : '8px',
                        bgcolor: 'background.paper',
                        borderRadius: 1,
                        boxShadow: 24,
                    }}
                >
                    <Typography 
                        variant="h4" 
                        sx={{ 
                            transition: 'transform 1s ease-in-out', 
                            transform: slideUp ? 'translateY(0px)' : 'translateY(20px)' 
                        }}
                    >
                        You Died
                    </Typography>
                    <Fade in={showResetButton}>
                        <Button variant="contained" onClick={handleDiedReset} sx={{ mt: 2, textTransform: 'none' }}>
                            Or... <PiEyesBold />
                        </Button>
                    </Fade>
                </Box>
            </Modal>

            <DiceRollDialog
                open={rollRequest !== null}
                request={rollRequest}
                onResult={handleVitalityRollResult}
                onClose={() => setRollRequest(null)}
            />
            <DiceResultDialog
                open={rollResult !== null}
                result={rollResult}
                onClose={() => setRollResult(null)}
            />
        </Box>
    );
};

export default CharacterVitalityCheck;
