import React, { useState } from 'react';
import { Box, Accordion, AccordionSummary, AccordionDetails, Button, Typography } from '@mui/material';
import { FaExpandAlt } from 'react-icons/fa';
import standardActions from '../../data/combat/standardActions.json';
import { Character } from '../../types/Character';

const CharacterActions = ({ character }: { character: Character }) => {
    const [usedFreeActions, setUsedFreeActions] = useState<Set<string>>(new Set());

    return (
        <Box>
            <CharacterFreeActions character={character} usedFreeActions={usedFreeActions} setUsedFreeActions={setUsedFreeActions} />
        </Box>
    );
};

interface CharacterFreeActionsProps {
    character: Character;
    usedFreeActions: Set<string>;
    setUsedFreeActions: React.Dispatch<React.SetStateAction<Set<string>>>;
}

const CharacterFreeActions = ({ character, usedFreeActions, setUsedFreeActions }: CharacterFreeActionsProps) => {
    const handleFreeAction = (actionName: string) => {
        if (!usedFreeActions.has(actionName)) {
            console.log(`Performing free action: ${actionName}`);
            setUsedFreeActions(prev => new Set(prev).add(actionName));
        }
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
        <Accordion>
            <AccordionSummary expandIcon={<FaExpandAlt />}>
                <Typography variant="h5">Free Actions</Typography>
            </AccordionSummary>
            <AccordionDetails>
                <Box sx={gridContainerSx}>
                    {standardActions.freeActions.map(action => (
                        <Box key={action.name} sx={gridItemSx}>
                            <Accordion>
                                <AccordionSummary expandIcon={<FaExpandAlt />}>
                                    <Typography>{action.name}</Typography>
                                </AccordionSummary>
                                <AccordionDetails>
                                    <Typography>
                                        {action.name === "Walking" ? `You can move up to ${Math.floor(character.speed / 2)}m for free.` : action.description}
                                    </Typography>
                                    <Button variant="contained" onClick={() => handleFreeAction(action.name)} disabled={usedFreeActions.has(action.name)}>
                                        Perform {action.name}
                                    </Button>
                                </AccordionDetails>
                            </Accordion>
                        </Box>
                    ))}
                </Box>
            </AccordionDetails>
        </Accordion>
    );
};

export default CharacterFreeActions;
