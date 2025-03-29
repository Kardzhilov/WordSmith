import React, { useState, useEffect } from 'react';
import { Box, Button, Modal, Typography, Fade } from '@mui/material';
import { BiSolidHappy } from 'react-icons/bi';
import { GiGrimReaper } from 'react-icons/gi';
import { PiEyesBold  } from "react-icons/pi";
import { Character } from '../../types/Character';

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

    const handleVitalityCheck = (pass: boolean) => {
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
                setShowResetButton(false); // Reset the button visibility state
                setExpandBox(false); // Reset the box expansion state
                setSlideUp(false); // Reset the slide up state
            }
        }
    };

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
        <Box display="flex" flexDirection="column" justifyContent="center" alignItems="center" mt={2} position="relative">
            <Box display="flex" justifyContent="center" alignItems="center" sx={{ gap: '8px' }}>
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
            <Box display="flex" justifyContent="center" sx={{ gap: '8px', mt: 2 }}>
                <Button variant="contained" color="success" onClick={() => handleVitalityCheck(true)}>Pass</Button>
                <Button variant="contained" color="error" onClick={() => handleVitalityCheck(false)}>Fail</Button>
                <Button variant="contained" onClick={handleResetVitalityChecks}>Reset</Button>
            </Box>
            <Box display="flex" justifyContent="center" sx={{ gap: '8px', mt: 2 }}>
                <Button variant="contained" onClick={handleCombatOver}>Combat Over</Button>
            </Box>
            <Modal open={openModal} onClose={handleCloseModal}>
                <Box
                    display="flex"
                    flexDirection="column"
                    justifyContent="center"
                    alignItems="center"
                    position="absolute"
                    top="50%"
                    left="50%"
                    sx={{ 
                        transform: 'translate(-50%, -50%)', 
                        transition: 'all 1s ease-in-out', 
                        width: expandBox ? 'auto' : 'auto', 
                        height: expandBox ? 'auto' : 'auto',
                        padding: expandBox ? '16px' : '8px'
                    }}
                    bgcolor="background.paper"
                    borderRadius={1}
                    boxShadow={24}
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
        </Box>
    );
};

export default CharacterVitalityCheck;
