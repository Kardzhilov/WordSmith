import React, { useState, useEffect } from 'react';
import { Box, Paper, Typography, Button, Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions } from '@mui/material';
import { FaRegCircle, FaCircle } from 'react-icons/fa';
import CharacterStats from './CharacterStats';
import { Character } from '../../types/Character';
import { FinalStats } from '../../utils/characterStatsUtils';
import actionCount from '../../data/combat/actionCount.json';
import CharacterBasicActions from './CharacterBasicActions';
import CharacterFreeActions from './CharacterFreeActions';
import CharacterVitalityCheck from './CharacterVitalityCheck';
import CharacterSpecialCombatAbilities from './SpecialCombatAbilities';

interface SubPageCombatProps {
    character: Character;
    finalStats: FinalStats;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
}

const SubPageCombat: React.FC<SubPageCombatProps> = ({ character, finalStats, setCharacter }) => {
    const [temporaryModifiers, setTemporaryModifiers] = useState<{ defense?: number }>({});
    const [actions, setActions] = useState<number>(0);
    const [spentActions, setSpentActions] = useState<number>(0);
    const [usedFreeActions, setUsedFreeActions] = useState<Set<string>>(new Set());
    const [usedNonFreeAction, setUsedNonFreeAction] = useState<boolean>(false);
    const [usedContinuedCatchBreath, setUsedContinuedCatchBreath] = useState<boolean>(false);
    const [persistentDefenseBonus, setPersistentDefenseBonus] = useState<number>(0);
    const [defenseBonusTurnsLeft, setDefenseBonusTurnsLeft] = useState<number>(0);
    const [turnStartStamina, setTurnStartStamina] = useState<number>(character.currentStamina);
    const [exitCombatDialogOpen, setExitCombatDialogOpen] = useState<boolean>(false);

    // Calculate stats after temporary modifiers
    const modifiedFinalStats = {
        ...finalStats,
        defense: (temporaryModifiers.defense !== undefined ? 
            temporaryModifiers.defense : finalStats.defense) + persistentDefenseBonus
    };

    useEffect(() => {
        // Calculate actions based on stamina at the start of turn using actionCount.json
        const staminaRanges = actionCount.Actions.Stamina;
        let calculatedActions = 0;
        
        // Convert the stamina ranges to numbers and find the appropriate action count
        for (const [actionValue, staminaRange] of Object.entries(staminaRanges)) {
            // Parse the stamina range (e.g., "1-10", "11-20", etc.)
            // For the "51+" case, we'll just check if stamina is >= 51
            if (staminaRange.includes('-')) {
                const [min, max] = staminaRange.split('-').map(Number);
                if (turnStartStamina >= min && turnStartStamina <= max) {
                    calculatedActions = Number(actionValue);
                    break;
                }
            } else if (staminaRange.includes('+')) {
                const min = Number(staminaRange.replace('+', ''));
                if (turnStartStamina >= min) {
                    calculatedActions = Number(actionValue);
                    break;
                }
            } else if (staminaRange === "0" && turnStartStamina === 0) {
                calculatedActions = Number(actionValue);
                break;
            }
        }
        
        setActions(calculatedActions);
    }, [turnStartStamina]);

    const handleEndTurn = () => {
        // Reset all temporary state
        setTemporaryModifiers({});
        setSpentActions(0);
        setUsedFreeActions(new Set());
        setUsedNonFreeAction(false);
        setUsedContinuedCatchBreath(false);
        
        // Set stamina for next turn to current stamina value
        setTurnStartStamina(character.currentStamina);

        // Handle persistent defense bonus duration
        if (defenseBonusTurnsLeft > 0) {
            const newTurnsLeft = defenseBonusTurnsLeft - 1;
            setDefenseBonusTurnsLeft(newTurnsLeft);
            if (newTurnsLeft <= 0) {
                setPersistentDefenseBonus(0);
            }
        }
    };

    const handleExitCombatConfirmed = () => {
        setExitCombatDialogOpen(false);
        handleEndTurn();
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            currentStamina: finalStats.maxStamina
        }));
    };

    const boxSx = { 
        display: 'flex', 
        flexDirection: 'column', 
        width: '100%',
        gap: 1,
        // Apply conditional styling for when health is 0
        opacity: character.currentHealth <= 0 ? 0.5 : 1
    };

    return (
        <Box sx={boxSx} className="subpage-content">
            <Paper elevation={2} sx={{ p: 1, mb: 1 }}>
                <Typography variant="h6" sx={{ mb: 0.5 }}>Actions</Typography>
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', mb: 1, gap: '8px', minHeight: 20 }}>
                    {Array.from({ length: actions }, (_, index) => (
                        index < spentActions ? <FaRegCircle key={index} /> : <FaCircle key={index} />
                    ))}
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Button
                        variant="outlined"
                        color="secondary"
                        size="small"
                        onClick={() => setExitCombatDialogOpen(true)}
                    >
                        Exit Combat
                    </Button>
                    <Button
                        variant="contained"
                        size="small"
                        onClick={handleEndTurn}
                    >
                        End Turn
                    </Button>
                </Box>
            </Paper>

            <Dialog
                open={exitCombatDialogOpen}
                onClose={() => setExitCombatDialogOpen(false)}
                aria-labelledby="exit-combat-dialog-title"
            >
                <DialogTitle id="exit-combat-dialog-title">Exit Combat?</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        Stamina will be fully restored. Are you sure you want to exit combat?
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setExitCombatDialogOpen(false)}>Cancel</Button>
                    <Button onClick={handleExitCombatConfirmed} color="secondary" variant="contained" autoFocus>
                        Exit Combat
                    </Button>
                </DialogActions>
            </Dialog>

            <CharacterStats 
                character={character} 
                finalStats={modifiedFinalStats} 
                setCharacter={setCharacter} 
                usedNonFreeAction={usedNonFreeAction} 
                setUsedNonFreeAction={setUsedNonFreeAction}
                usedContinuedCatchBreath={usedContinuedCatchBreath}
                setUsedContinuedCatchBreath={setUsedContinuedCatchBreath}
            />
            {character.currentHealth > 0 ? (
                <>
                    <CharacterFreeActions
                        character={character}
                        usedFreeActions={usedFreeActions}
                        setUsedFreeActions={setUsedFreeActions}
                    />
                    <CharacterBasicActions
                        character={character}
                        actions={actions}
                        spentActions={spentActions}
                        setSpentActions={setSpentActions}
                        setPersistentDefenseBonus={setPersistentDefenseBonus}
                        setDefenseBonusTurnsLeft={setDefenseBonusTurnsLeft}
                        setCharacter={setCharacter}
                        finalStats={finalStats}
                        usedNonFreeAction={usedNonFreeAction}
                        setUsedNonFreeAction={setUsedNonFreeAction}
                        usedContinuedCatchBreath={usedContinuedCatchBreath}
                        setUsedContinuedCatchBreath={setUsedContinuedCatchBreath}
                    />
                    <CharacterSpecialCombatAbilities
                        character={character}
                        setCharacter={setCharacter}
                        actions={actions}
                        spentActions={spentActions}
                        setSpentActions={setSpentActions}
                        usedNonFreeAction={usedNonFreeAction}
                        setUsedNonFreeAction={setUsedNonFreeAction}
                    />
                </>
            ) : (
                <CharacterVitalityCheck
                    character={character}
                    setCharacter={setCharacter}
                />
            )}
        </Box>
    );
};

export default SubPageCombat;
