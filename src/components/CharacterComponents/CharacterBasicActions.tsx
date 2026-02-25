import React, { useState } from 'react';
import { Box, Accordion, AccordionSummary, AccordionDetails, Button, Typography, IconButton } from '@mui/material';
import { FaExpandAlt, FaPlus, FaMinus } from 'react-icons/fa';
import standardActions from '../../data/combat/standardActions.json';
import { Character } from '../../types/Character';
import CharacterProficientWeapon from './CharacterProficientWeapon';
import { getShieldDefenseBonus } from '../../utils/characterStatsUtils';

interface CharacterBasicActionsProps {
    character: Character;
    actions: number;
    spentActions: number;
    setSpentActions: React.Dispatch<React.SetStateAction<number>>;
    setPersistentDefenseBonus: React.Dispatch<React.SetStateAction<number>>;
    setDefenseBonusTurnsLeft: React.Dispatch<React.SetStateAction<number>>;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
    finalStats: {
        maxStamina: number;
    };
    usedNonFreeAction: boolean;
    setUsedNonFreeAction: React.Dispatch<React.SetStateAction<boolean>>;
    usedContinuedCatchBreath: boolean;
    setUsedContinuedCatchBreath: React.Dispatch<React.SetStateAction<boolean>>;
}

const CharacterBasicActions = ({ character, actions, spentActions, setSpentActions, setPersistentDefenseBonus, setDefenseBonusTurnsLeft, setCharacter, finalStats, usedNonFreeAction, setUsedNonFreeAction, usedContinuedCatchBreath, setUsedContinuedCatchBreath }: CharacterBasicActionsProps) => {
    const [lastAction, setLastAction] = useState<string | null>(null);
    const [moveDistance, setMoveDistance] = useState<number>(character.speed);

    const handleStandardAction = (actionName: string) => {
        // Catch your breath doesn't require an action and sets all available actions to 0
        if (actionName === "Catch your breath") {
            handleCatchBreath();
            return;
        }

        // If not Catch your breath, check if we have actions left
        if (spentActions < actions) {
            if (actionName === "Defend") {
                // Use double shield defense if shield is equipped, otherwise use base +10
                const shieldDefenseBonus = getShieldDefenseBonus(character);
                const defenseBonus = shieldDefenseBonus > 0 ? shieldDefenseBonus : 10;
                
                setPersistentDefenseBonus(defenseBonus);
                setDefenseBonusTurnsLeft(2); // Lasts until end of next turn (2 turns total: current + next)
                setCharacter(prevCharacter => ({
                    ...prevCharacter,
                    currentStamina: Math.max(prevCharacter.currentStamina - 1, 0)
                }));
                setUsedNonFreeAction(true);
            } else if (actionName === "Continued catch your breath") {
                handleContinuedCatchBreath();
            } else if (actionName === "Moving") {
                handleMove();
                setUsedNonFreeAction(true);
            } else {
                handleAttack(actionName);
                setUsedNonFreeAction(true);
            }
            
            setSpentActions(prev => prev + 1);
            setLastAction(actionName);
        }
    };

    const handleCatchBreath = () => {
        const restoreAmount = Math.max(Math.ceil(finalStats.maxStamina / 4), 3);
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            currentStamina: Math.min(prevCharacter.currentStamina + restoreAmount, finalStats.maxStamina)
        }));
        setSpentActions(actions); // Set available actions to 0 for that turn
        setLastAction("Catch your breath");
        setUsedNonFreeAction(true);
    };

    const handleContinuedCatchBreath = () => {
        const restoreAmount = Math.max(Math.ceil(finalStats.maxStamina / 2), 5);
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            currentStamina: Math.min(prevCharacter.currentStamina + restoreAmount, finalStats.maxStamina)
        }));
        setSpentActions(actions); // Set available actions to 0 for that turn
        setUsedContinuedCatchBreath(true); // Mark that continued catch breath was used
        setLastAction("Continued catch your breath");
    };

    const handleMove = () => {
        const staminaCost = Math.ceil(moveDistance / character.speed) * 2;
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            currentStamina: Math.max(prevCharacter.currentStamina - staminaCost, 0)
        }));
    };

    const handleAttack = (actionName: string) => {
        const action = standardActions.standardStaminaAttacks.find(a => a.name === actionName);
        if (action) {
            setCharacter(prevCharacter => ({
                ...prevCharacter,
                currentStamina: Math.max(prevCharacter.currentStamina - action.cost, 0)
            }));
        }
    };

    const handleProficientWeaponAttack = (_weaponName: string) => {
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            currentStamina: Math.max(prevCharacter.currentStamina - 3, 0)
        }));
        setSpentActions(prev => prev + 1);
        setUsedNonFreeAction(true);
    };

    const increaseMoveDistance = () => {
        setMoveDistance(prev => prev + character.speed);
    };

    const decreaseMoveDistance = () => {
        setMoveDistance(prev => Math.max(prev - character.speed, character.speed));
    };

    const gridContainerSx = {
        display: 'flex',
        flexWrap: 'wrap',
        gap: '16px'
    };

    const gridItemSx = {
        flex: '1 1 calc(50% - 16px)',
        boxSizing: 'border-box'
    };

    return (
        <div>
            <Accordion>
                <AccordionSummary expandIcon={<FaExpandAlt />}>
                    <Typography variant="h5">Standard Actions</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <Box sx={gridContainerSx}>
                        {standardActions.standardStaminaActions.map(action => (
                            <Box key={action.name} sx={gridItemSx}>
                                <Accordion>
                                    <AccordionSummary expandIcon={<FaExpandAlt />}>
                                        <Typography>{action.name}</Typography>
                                    </AccordionSummary>
                                    <AccordionDetails>
                                        <Typography>
                                            {action.name === "Catch your breath" ? `Restore 1/4 of max stamina (minimum of 3): ${Math.max(Math.ceil(finalStats.maxStamina / 4), 3)}` : action.name === "Continued catch your breath" ? `Restore 1/2 of max stamina (minimum of 5): ${Math.max(Math.ceil(finalStats.maxStamina / 2), 5)}` : action.description}
                                        </Typography>
                                        {action.name === "Moving" && (
                                            <Box display="flex" alignItems="center">
                                                <IconButton onClick={decreaseMoveDistance}>
                                                    <FaMinus />
                                                </IconButton>
                                                <Typography>{moveDistance}m</Typography>
                                                <IconButton onClick={increaseMoveDistance}>
                                                    <FaPlus />
                                                </IconButton>
                                            </Box>
                                        )}
                                        <Button
                                            variant="contained"
                                            onClick={() => handleStandardAction(action.name)}
                                            disabled={
                                                action.name === "Catch your breath"
                                                    ? usedNonFreeAction || usedContinuedCatchBreath // Catch breath - disabled if used non-free action or already used continued catch breath
                                                    : action.name === "Continued catch your breath"
                                                        ? (lastAction !== "Catch your breath" || spentActions >= actions) // Continued catch breath - disabled if not after catch breath or no actions left
                                                        : (character.currentStamina <= 0 || spentActions >= actions) // All other actions - disabled if no stamina or no actions left
                                            }
                                        >
                                            Perform {action.name} {
                                                action.name === "Moving" 
                                                    ? `(${Math.ceil(moveDistance / character.speed) * 2} stamina)` 
                                                    : action.name === "Defend" 
                                                        ? `(${standardActions.standardStaminaActions.find(a => a.name === "Defend")?.cost} stamina${getShieldDefenseBonus(character) > 0 ? `, +${getShieldDefenseBonus(character)} shield bonus` : `, +10 defense`})` 
                                                        : ""
                                            }
                                        </Button>
                                    </AccordionDetails>
                                </Accordion>
                            </Box>
                        ))}
                    </Box>
                </AccordionDetails>
            </Accordion>
            <Accordion>
                <AccordionSummary expandIcon={<FaExpandAlt />}>
                    <Typography variant="h5">Standard Attacks</Typography>
                </AccordionSummary>
                <AccordionDetails>
                    <Box sx={gridContainerSx}>
                        {standardActions.standardStaminaAttacks.map(action => (
                            <Box key={action.name} sx={gridItemSx}>
                                <Accordion>
                                    <AccordionSummary expandIcon={<FaExpandAlt />}>
                                        <Typography>{action.name}</Typography>
                                    </AccordionSummary>
                                    <AccordionDetails>
                                        <Typography>
                                            {action.description}
                                            <br />
                                            Hit Modifier: {action.hit}
                                            <br />
                                            Damage: {action.damage}
                                        </Typography>
                                        <Button 
                                            variant="contained" 
                                            onClick={() => handleStandardAction(action.name)} 
                                            disabled={character.currentStamina <= 0 || spentActions >= actions}
                                        >
                                            {action.name} ({action.cost} stamina)
                                        </Button>
                                    </AccordionDetails>
                                </Accordion>
                            </Box>
                        ))}
                        {character.proficientWeapons && character.proficientWeapons.map(weapon => (
                            <Box key={weapon.name} sx={gridItemSx}>
                                <Accordion>
                                    <AccordionSummary expandIcon={<FaExpandAlt />}>
                                        <Typography>Attack with {weapon.name}</Typography>
                                    </AccordionSummary>
                                    <AccordionDetails>
                                        <Typography>
                                            {weapon.description && (
                                                <>
                                                    {weapon.description}
                                                    <br />
                                                </>
                                            )}
                                            Hit Modifier: {weapon.hit}
                                            <br />
                                            Damage: {weapon.damage}
                                        </Typography>
                                        <Button 
                                            variant="contained" 
                                            onClick={() => handleProficientWeaponAttack(weapon.name)} 
                                            disabled={character.currentStamina <= 0 || spentActions >= actions}
                                        >
                                            Attack ({3} stamina)
                                        </Button>
                                    </AccordionDetails>
                                </Accordion>
                            </Box>
                        ))}
                        <CharacterProficientWeapon character={character} setCharacter={setCharacter} />
                    </Box>
                </AccordionDetails>
            </Accordion>
        </div>
    );
};

export default CharacterBasicActions;
