import React, { useState } from 'react';
import { Box, Accordion, AccordionSummary, AccordionDetails, Button, Typography, IconButton } from '@mui/material';
import { FaExpandAlt, FaPlus, FaMinus } from 'react-icons/fa';
import standardActions from '../../data/combat/standardActions.json';
import { Character } from '../../types/Character';
import CharacterProficientWeapon from './CharacterProficientWeapon';

interface CharacterBasicActionsProps {
    character: Character;
    actions: number;
    spentActions: number;
    setSpentActions: React.Dispatch<React.SetStateAction<number>>;
    setTemporaryModifiers: React.Dispatch<React.SetStateAction<{ defense?: number }>>;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
    finalStats: {
        maxStamina: number;
    };
}

const CharacterBasicActions = ({ character, actions, spentActions, setSpentActions, setTemporaryModifiers, setCharacter, finalStats }: CharacterBasicActionsProps) => {
    const [lastAction, setLastAction] = useState<string | null>(null);
    const [moveDistance, setMoveDistance] = useState<number>(character.speed);

    const handleStandardAction = (actionName: string) => {
        if (spentActions < actions) {
            if (actionName === "Defend") {
                setTemporaryModifiers({ defense: 10 });
                setCharacter(prevCharacter => ({
                    ...prevCharacter,
                    currentStamina: Math.max(prevCharacter.currentStamina - 1, 0)
                }));
            } else if (actionName === "Catch your breath") {
                handleCatchBreath();
            } else if (actionName === "Continued catch your breath") {
                handleContinuedCatchBreath();
            } else if (actionName === "Moving") {
                handleMove();
            } else {
                handleAttack(actionName);
            }
            // Implement other standard action logic here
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
    };

    const handleContinuedCatchBreath = () => {
        const restoreAmount = Math.max(Math.ceil(finalStats.maxStamina / 2), 5);
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            currentStamina: Math.min(prevCharacter.currentStamina + restoreAmount, finalStats.maxStamina)
        }));
        setSpentActions(actions); // Set available actions to 0 for that turn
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

    const handleProficientWeaponAttack = (weaponName: string) => {
        setCharacter(prevCharacter => ({
            ...prevCharacter,
            currentStamina: Math.max(prevCharacter.currentStamina - 3, 0)
        }));
        setSpentActions(prev => prev + 1);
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
                                        <Button variant="contained" onClick={() => handleStandardAction(action.name)} disabled={spentActions >= actions || (action.name === "Continued catch your breath" && lastAction !== "Catch your breath")}>
                                            Perform {action.name} {action.name === "Moving" ? `(${Math.ceil(moveDistance / character.speed) * 2} stamina)` : action.name === "Defend" ? `(${standardActions.standardStaminaActions.find(a => a.name === "Defend")?.cost} stamina)` : ""}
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
                                        <Button variant="contained" onClick={() => handleStandardAction(action.name)} disabled={spentActions >= actions}>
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
                                        <Button variant="contained" onClick={() => handleProficientWeaponAttack(weapon.name)} disabled={spentActions >= actions}>
                                            Attack ({3} stamina)
                                        </Button>
                                    </AccordionDetails>
                                </Accordion>
                            </Box>
                        ))}
                        <CharacterProficientWeapon character={character} setCharacter={setCharacter} handleStandardAction={handleStandardAction} />
                    </Box>
                </AccordionDetails>
            </Accordion>
        </div>
    );
};

export default CharacterBasicActions;
