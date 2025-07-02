import React, { useState, useEffect } from 'react';
import { Box, Paper, Typography, Button } from '@mui/material';
import { FaRegCircle, FaCircle } from 'react-icons/fa';
import CharacterStats from './CharacterStats';
import { Character } from '../../types/Character';
import actionCount from '../../data/combat/actionCount.json';
import CharacterBasicActions from './CharacterBasicActions';
import CharacterFreeActions from './CharacterFreeActions';
import CharacterVitalityCheck from './CharacterVitalityCheck';
import CharacterSpecialCombatAbilities from './SpecialCombatAbilities';

interface SubPageCombatProps {
    character: Character;
    finalStats: any;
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

    // Calculate stats after temporary modifiers
    const modifiedFinalStats = {
        ...finalStats,
        defense: (temporaryModifiers.defense !== undefined ? 
            temporaryModifiers.defense : finalStats.defense) + persistentDefenseBonus
    };

    useEffect(() => {
        // Calculate actions based on current stamina using actionCount.json
        const staminaRanges = actionCount.Actions.Stamina;
        let calculatedActions = 0;
        
        // Convert the stamina ranges to numbers and find the appropriate action count
        for (const [actionValue, staminaRange] of Object.entries(staminaRanges)) {
            // Parse the stamina range (e.g., "1-10", "11-20", etc.)
            // For the "51+" case, we'll just check if stamina is >= 51
            if (staminaRange.includes('-')) {
                const [min, max] = staminaRange.split('-').map(Number);
                if (character.currentStamina >= min && character.currentStamina <= max) {
                    calculatedActions = Number(actionValue);
                    break;
                }
            } else if (staminaRange.includes('+')) {
                const min = Number(staminaRange.replace('+', ''));
                if (character.currentStamina >= min) {
                    calculatedActions = Number(actionValue);
                    break;
                }
            } else if (staminaRange === "0" && character.currentStamina === 0) {
                calculatedActions = Number(actionValue);
                break;
            }
        }
        
        setActions(calculatedActions);
    }, [character.currentStamina]);

    const handleEndTurn = () => {
        // Reset all temporary state
        setTemporaryModifiers({});
        setSpentActions(0);
        setUsedFreeActions(new Set());
        setUsedNonFreeAction(false);
        setUsedContinuedCatchBreath(false);

        // Handle persistent defense bonus duration
        if (defenseBonusTurnsLeft > 0) {
            const newTurnsLeft = defenseBonusTurnsLeft - 1;
            setDefenseBonusTurnsLeft(newTurnsLeft);
            if (newTurnsLeft <= 0) {
                setPersistentDefenseBonus(0);
            }
        }

        // Update character based on end of turn effects
        // e.g., regeneration
        const regenAmount = finalStats.regenerationRate;
        if (regenAmount > 0 && character.currentHealth < finalStats.maxHealth) {
            const newHealth = Math.min(character.currentHealth + regenAmount, finalStats.maxHealth);
            setCharacter(prevCharacter => ({
                ...prevCharacter,
                currentHealth: newHealth
            }));
        }
    };

    const handleExitCombat = () => {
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
            <Typography variant="h6">Actions</Typography>
            <Box display="flex" justifyContent="center" alignItems="center" mb={2} position="relative">
                <Box display="flex" justifyContent="center" sx={{ gap: '8px' }}>
                    {Array.from({ length: actions }, (_, index) => (
                        index < spentActions ? <FaRegCircle key={index} /> : <FaCircle key={index} />
                    ))}
                </Box>
                <Button variant="contained" onClick={handleEndTurn} sx={{ position: 'absolute', right: 0 }}>End Turn</Button>
            </Box>
            </Paper>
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
                    />
                </>
            ) : (
                <CharacterVitalityCheck
                    character={character}
                    setCharacter={setCharacter}
                />
            )}
            
            {/* Exit Combat Button */}
            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
                <Button 
                    variant="contained" 
                    color="secondary" 
                    onClick={handleExitCombat}
                    sx={{ minWidth: 150 }}
                >
                    Exit Combat
                </Button>
            </Box>
        </Box>
    );
};

export default SubPageCombat;
