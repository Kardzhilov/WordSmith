import React, { useState, useEffect } from 'react';
import { Box, Paper, Typography, Button } from '@mui/material';
import { FaRegCircle, FaCircle } from 'react-icons/fa';
import CharacterStats from './CharacterStats';
import { Character } from '../../types/Character';
import actionCount from '../../data/combat/actionCount.json';
import CharacterBasicActions from './CharacterBasicActions';
import CharacterFreeActions from './CharacterFreeActions';
import CharacterVitalityCheck from './CharacterVitalityCheck';
import CharacterSpecialCombatAbilities from './CharacterSpecialCombatAbilities';

interface SubPageCombatProps {
    character: Character;
    finalStats: any;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
}

const SubPageCombat = ({ character, finalStats, setCharacter }: SubPageCombatProps) => {
    const [actions, setActions] = useState<number>(0);
    const [spentActions, setSpentActions] = useState<number>(0);
    const [usedFreeActions, setUsedFreeActions] = useState<Set<string>>(new Set());
    const [startTurnStamina, setStartTurnStamina] = useState<number>(character.currentStamina);
    const [temporaryModifiers, setTemporaryModifiers] = useState<{ defense?: number }>({});
    const [vitalityChecks, setVitalityChecks] = useState<{ passed: boolean }[]>(character.vitalityChecks || []);
    const [vitalityPasses, setVitalityPasses] = useState<number>(0);

    useEffect(() => {
        const stamina = startTurnStamina;
        let actionCountKey = Object.keys(actionCount.Actions.Stamina).find(key => {
            const range = actionCount.Actions.Stamina[key as keyof typeof actionCount.Actions.Stamina].split('-');
            const min = parseInt(range[0]);
            const max = range[1] === '+' ? Infinity : parseInt(range[1]);
            return stamina >= min && stamina <= max;
        });
        setActions(parseInt(actionCountKey || '0'));
    }, [startTurnStamina]);

    useEffect(() => {
        if (vitalityPasses >= 3) {
            setCharacter(prev => ({
                ...prev,
                currentHealth: 1
            }));
            setVitalityPasses(0);
        }
    }, [vitalityPasses, setCharacter]);

    const handleEndTurn = () => {
        setSpentActions(0);
        setUsedFreeActions(new Set());
        setStartTurnStamina(character.currentStamina);
        setTemporaryModifiers({});
        // Implement any additional logic needed at the end of a turn
    };

    const boxSx = {
        width: '90%'
    };

    const modifiedFinalStats = {
        ...finalStats,
        defense: finalStats.defense + (temporaryModifiers.defense || 0)
    };

    return (
        <Box sx={boxSx}>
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
            <CharacterStats character={character} finalStats={modifiedFinalStats} setCharacter={setCharacter} />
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
                        setTemporaryModifiers={setTemporaryModifiers}
                        setCharacter={setCharacter}
                        finalStats={finalStats} // Pass finalStats here
                    />
                    <CharacterSpecialCombatAbilities
                        character={character}
                        setCharacter={setCharacter}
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
