import React, { useState, useContext } from 'react';
import { Tooltip, Box, IconButton, Menu, MenuItem, Modal, Accordion, AccordionSummary, AccordionDetails, Typography, Button } from "@mui/material";
import { FaCog, FaArrowCircleDown, FaTree, FaHourglassHalf, FaSave, FaEdit, FaTrashAlt } from 'react-icons/fa';
import { 
    GiUnstableOrb, 
    GiPositionMarker,
    GiCampfire, 
    Gi3dMeeple, 
    GiKnapsack, 
    GiScrollQuill, 
    GiWaxTablet, 
    GiTiedScroll, 
    GiBarbute, 
    GiCaesar, 
    GiCharacter,
    GiSkills,
    GiCrossedSwords,
} from 'react-icons/gi';
import CharacterModifiersBase from './CharacterModifiersBase.tsx';
import CharacterModifiersWords from './CharacterModifiersWords.tsx';
import CharacterModifiersGrowth from './CharacterModifiersGrowth.tsx';
import CharacterModifiersOther from './CharacterModifiersOther.tsx';
import { Character } from '../../types/Character.ts';
import { deleteFile } from '../../logic/utils/gapiUtils';
import { useNavigate } from 'react-router-dom';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';

const side = "right"; // TODO: Make this a prop imported from user settings

const buttonStyle = (isActive: boolean) => ({
    width: '60px',
    height: '60px',
    border: '2px solid', // TODO play with border color?
    borderRadius: side === 'right' ? '10px 0 0 10px' : '0 10px 10px 0', // Rounded corners towards the middle
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: isActive ? 'primary.main' : '', // Change background color if active
    zIndex: 999, // Lower than navbar (9000) but higher than content
    '& svg': {
        fontSize: '3rem', // Set the scale of the icon
    },
    '@media (max-width: 600px)': {
        width: '50px',
        height: '50px',
        '& svg': {
            fontSize: '2.5rem',
        },
    },
});

type SideBarProps = {
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
    setActivePage: React.Dispatch<React.SetStateAction<"character" | "inventory" | "notes" | "combat" | "time">>;
    activePage: "character" | "inventory" | "notes" | "combat" | "time";
};

const SideBar = ({ character, setCharacter, setActivePage, activePage } : SideBarProps) => {
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState<boolean | null>(null);
    const navigate = useNavigate();
    const { setCharacterToDefault, saveCharacter } = useContext(ActiveCharacterContext);

    const handleButtonClick = (buttonName: "character" | "inventory" | "notes" | "combat" | "time" | 'mods') => {
        if (buttonName !== null && buttonName !== 'mods' && buttonName !== activePage) {
            setActivePage(buttonName);
        }
    };

    const handleModsClick = (event: React.MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
        setAnchorEl(null);
    };

    const handleSaveClick = async () => {
        try {
            await saveCharacter();
            setSaveSuccess(true);
            setTimeout(() => setSaveSuccess(null), 3000); // Reset status after 3 seconds
        } catch (error) {
            console.error("Error saving character:", error);
            setSaveSuccess(false);
            setTimeout(() => setSaveSuccess(null), 3000); // Reset status after 3 seconds
        }
        handleClose(); // Close the menu
    };

    const handleModifyValuesClick = () => {
        setIsModalOpen(true);
        handleClose();
    };

    const handleDeleteCharacterClick = () => {
        setIsDeleteModalOpen(true);
        handleClose();
    };

    const handleModalClose = () => {
        setIsModalOpen(false);
    };

    const handleDeleteModalClose = () => {
        setIsDeleteModalOpen(false);
    };

    const handleConfirmDelete = async () => {
        try {
            console.log("Character ID:", character.id); // Log the character ID
            if (character.id) {
                await deleteFile(character.id); // Assuming character has an id property
                console.log("Character deleted successfully");
            } else {
                console.error("Character ID is undefined");
            }
            setCharacterToDefault();
            setIsDeleteModalOpen(false);
            navigate('/characters'); // Navigate to the new character page
        } catch (error) {
            console.error("Error deleting character:", error);
        }
    };

    const AccordionSx = { mt: 2, '&:last-child': { mb: 2 } };

    return (
        <Box sx={{
            position: 'fixed',
            top: 'calc(50% + 32px)', // Add half the navbar height to center in the remaining space
            transform: 'translateY(-50%)',
            [side]: '0',
            display: 'flex',
            flexDirection: 'column',
            gap: '30px',
            overflowY: 'auto',
            maxHeight: 'calc(100vh - 104px)', // 40px + 64px for navbar
            padding: '20px 0',
            zIndex: 1000, // Lower than navbar
            '&::-webkit-scrollbar': {
                width: '6px',
            },
            '&::-webkit-scrollbar-thumb': {
                backgroundColor: 'rgba(0,0,0,0.2)',
                borderRadius: '3px',
            },
            '&::-webkit-scrollbar-track': {
                backgroundColor: 'rgba(0,0,0,0.05)',
            },
            '@media (max-height: 600px)': {
                gap: '15px',
                maxHeight: 'calc(100vh - 84px)', // 20px + 64px for navbar
                padding: '10px 0',
            },
            '@media (max-width: 768px)': {
                [side]: '0',
                '&::-webkit-scrollbar': {
                    width: '4px',
                },
            },
            '@media (max-width: 600px)': {
                top: 'calc(50% + 28px)', // Adjust for smaller navbar on mobile
                maxHeight: 'calc(100vh - 76px)', // 20px + 56px for navbar
            },
        }}>
            {/* Display save feedback */}
            {saveSuccess !== null && (
                <Box sx={{
                    position: 'fixed',
                    bottom: '10px',
                    [side]: '80px',
                    backgroundColor: saveSuccess ? 'success.main' : 'error.main',
                    color: 'white',
                    padding: '5px 10px',
                    borderRadius: '4px',
                    zIndex: 1001,
                }}>
                    {saveSuccess ? 'Saved successfully!' : 'Save failed!'}
                </Box>
            )}
            
            <Tooltip title="Character">
                <IconButton 
                    sx={buttonStyle(activePage === 'character')} 
                    onClick={() => handleButtonClick('character')}
                > 
                    <GiBarbute />
                </IconButton>
            </Tooltip>
            <Tooltip title="Inventory">
                <IconButton 
                    sx={buttonStyle(activePage === 'inventory')} 
                    onClick={() => handleButtonClick('inventory')}
                > 
                    <GiKnapsack />
                </IconButton>
            </Tooltip>
            <Tooltip title="Notes/Backstory">
                <IconButton 
                    sx={buttonStyle(activePage === 'notes')} 
                    onClick={() => handleButtonClick('notes')}
                > 
                    <GiScrollQuill />
                </IconButton>
            </Tooltip>
            <Tooltip title="Combat">
                <IconButton 
                    sx={buttonStyle(activePage === 'combat')} 
                    onClick={() => handleButtonClick('combat')}
                > 
                    <GiCrossedSwords />
                </IconButton>
            </Tooltip>
            <Tooltip title="Time">
                <IconButton 
                    sx={buttonStyle(activePage === 'time')} 
                    onClick={() => handleButtonClick('time')}
                > 
                    <GiCampfire />
                </IconButton>
            </Tooltip>
            <Tooltip title="Mods">
                <IconButton 
                    sx={buttonStyle(false)} // Always false to not show active state
                    onClick={handleModsClick}
                > 
                    <FaCog />
                </IconButton>
            </Tooltip>
            <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleClose}
            >
                <MenuItem onClick={handleSaveClick}>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <FaSave style={{ marginRight: '8px' }} />
                        Save Character
                    </Box>
                </MenuItem>
                <MenuItem onClick={handleModifyValuesClick}>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <FaEdit style={{ marginRight: '8px' }} />
                        Modify Values
                    </Box>
                </MenuItem>
                <MenuItem 
                    onClick={handleDeleteCharacterClick}
                    sx={{ color: 'error.dark' }}
                >
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <FaTrashAlt style={{ marginRight: '8px' }} />
                        Delete Character
                    </Box>
                </MenuItem>
            </Menu>
            <Modal
                open={isModalOpen}
                onClose={handleModalClose}
            >
                <Box sx={{ 
                    width: 600, 
                    margin: 'auto', 
                    mt: '10%', 
                    p: 2, 
                    backgroundColor: theme => theme.palette.mode === 'dark' ? '#333' : 'white', 
                    color: theme => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.87)' : 'inherit',
                    borderRadius: 1 
                }}>
                    <Accordion sx={AccordionSx}>
                        <AccordionSummary expandIcon={<FaArrowCircleDown />}>
                            Modify Base Stats
                        </AccordionSummary>
                        <AccordionDetails>
                            <CharacterModifiersBase
                                character={character}
                                setCharacter={setCharacter}
                            />
                        </AccordionDetails>
                    </Accordion>
                    <Accordion sx={AccordionSx}>
                        <AccordionSummary expandIcon={<FaArrowCircleDown />}>
                            Modify Growth Stats
                        </AccordionSummary>
                        <AccordionDetails>
                            <CharacterModifiersGrowth
                                character={character}
                                setCharacter={setCharacter}
                            />
                        </AccordionDetails>
                    </Accordion>
                    <Accordion sx={AccordionSx}>
                        <AccordionSummary expandIcon={<FaArrowCircleDown />}>
                            Modify Words
                        </AccordionSummary>
                        <AccordionDetails>
                            <CharacterModifiersWords
                                character={character}
                                setCharacter={setCharacter}
                            />
                        </AccordionDetails>
                    </Accordion>
                    <Accordion sx={AccordionSx}>
                        <AccordionSummary expandIcon={<FaArrowCircleDown />}>
                            Modify Other
                        </AccordionSummary>
                        <AccordionDetails>
                            <CharacterModifiersOther
                                character={character}
                                setCharacter={setCharacter}
                            />
                        </AccordionDetails>
                    </Accordion>
                </Box>
            </Modal>
            <Modal
                open={isDeleteModalOpen}
                onClose={handleDeleteModalClose}
            >
                <Box sx={{ 
                    width: 400, 
                    margin: 'auto', 
                    mt: '20%', 
                    p: 2, 
                    backgroundColor: theme => theme.palette.mode === 'dark' ? '#333' : 'white', 
                    color: theme => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.87)' : 'inherit',
                    borderRadius: 1, 
                    textAlign: 'center' 
                }}>
                    <Typography variant="h6">Confirm Delete</Typography>
                    <Typography variant="body1" sx={{ mt: 2 }}>
                        Are you sure you want to delete this character?
                    </Typography>
                    <Box display="flex" justifyContent="center" sx={{ gap: '16px', mt: 2 }}>
                        <Button variant="contained" color="error" onClick={handleConfirmDelete}>
                            Delete
                        </Button>
                        <Button variant="contained" onClick={handleDeleteModalClose}>
                            Cancel
                        </Button>
                    </Box>
                </Box>
            </Modal>
        </Box>
    );
};

export default SideBar;