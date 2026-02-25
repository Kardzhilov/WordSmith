import React, { useState, useContext, useEffect, useCallback, useRef } from 'react';
import { Tooltip, Box, IconButton, Menu, MenuItem, Modal, Accordion, AccordionSummary, AccordionDetails, Typography, Button, useTheme, useMediaQuery, TextField } from "@mui/material";
import { FaCog, FaArrowCircleDown, FaSave, FaEdit, FaTrashAlt, FaChevronLeft, FaChevronRight, FaUsers, FaShareAlt } from 'react-icons/fa';
import { 
    GiKnapsack, 
    GiScrollQuill, 
    GiBarbute, 
    GiCrossedSwords,
    GiInspiration
} from 'react-icons/gi';
import CharacterModifiersBase from './CharacterModifiersBase.tsx';
import CharacterModifiersWords from './CharacterModifiersWords.tsx';
import CharacterModifiersGrowth from './CharacterModifiersGrowth.tsx';
import CharacterModifiersOther from './CharacterModifiersOther.tsx';
import ShareStatsModal from './ShareStatsModal.tsx';
import { Character } from '../../types/Character.ts';
import { deleteFile } from '../../logic/utils';
import { useNavigate } from 'react-router-dom';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import { UserPreferencesContext } from '../contexts/UserPreferencesContext';
import { processDelevel } from '../../services/characterService';
import './SideBar.css';

type SideBarProps = {
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
    setActivePage: React.Dispatch<React.SetStateAction<"character" | "inventory" | "notes" | "combat" | "skills" | "party">>;
    activePage: "character" | "inventory" | "notes" | "combat" | "skills" | "party";
    onCollapseChange?: (collapsed: boolean) => void; // Optional callback for collapse state
};

const SideBar = ({ character, setCharacter, setActivePage, activePage, onCollapseChange } : SideBarProps) => {
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isShareStatsModalOpen, setIsShareStatsModalOpen] = useState(false);

    // State for De-level feature
    const [isDelevelModalOpen, setIsDelevelModalOpen] = useState(false);
    const [levelsToDelevel, setLevelsToDelevel] = useState<string>("1");

    const [saveSuccess, setSaveSuccess] = useState<boolean | null>(null);
    const navigate = useNavigate();
    const { setCharacterToDefault, saveCharacter } = useContext(ActiveCharacterContext);
    const { preferences } = useContext(UserPreferencesContext);
    const side = preferences.sidebarPosition; // Use sidebarPosition from user preferences
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const isSmallMobile = useMediaQuery('(max-width:480px)');
    
    // State for sidebar collapse functionality
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isHovering, setIsHovering] = useState(false);
    const collapseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const triggerRef = useRef<HTMLDivElement>(null);

    // Call the onCollapseChange callback when isCollapsed changes
    useEffect(() => {
        if (onCollapseChange) {
            onCollapseChange(isCollapsed);
        }
    }, [isCollapsed, onCollapseChange]);

    // Reset collapse timer whenever user interacts with sidebar
    const resetCollapseTimer = useCallback(() => {
        if (isSmallMobile) {
            if (collapseTimeoutRef.current) {
                clearTimeout(collapseTimeoutRef.current);
            }
            collapseTimeoutRef.current = setTimeout(() => {
                if (!isHovering) {
                    setIsCollapsed(true);
                }
            }, 3000);
        }
    }, [isSmallMobile, isHovering]);

    // Dynamic button style based on screen size and collapse state
    const buttonStyle = (isActive: boolean) => ({
        width: isMobile ? (isSmallMobile ? '38px' : '42px') : '60px',
        height: isMobile ? (isSmallMobile ? '38px' : '42px') : '60px',
        border: '2px solid', // TODO play with border color?
        borderRadius: side === 'right' ? '10px 0 0 10px' : '0 10px 10px 0', // Rounded corners towards the middle
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: isActive 
            ? 'primary.main' 
            : 'var(--ws-sidebar-bg)',
        borderColor: isActive
            ? 'primary.dark'
            : 'var(--ws-border-strong)',
        boxShadow: '0 1px 4px var(--ws-shadow-light)',
        zIndex: 999, // Lower than navbar (9000) but higher than content
        padding: isMobile ? '6px' : '8px',
        margin: isMobile ? '1px 0' : '2px 0',
        '& svg': {
            fontSize: isMobile ? (isSmallMobile ? '1.5rem' : '1.8rem') : '3rem', // Set the scale of the icon
            color: isActive
                ? 'var(--ws-text-inverse)'   // Contrasting icon on primary bg
                : 'var(--ws-sidebar-text)',   // Visible icon on sidebar bg
        },
    });

    // Handle sidebar collapse/expand logic for small mobile screens
    useEffect(() => {
        // Only apply collapsing behavior on small mobile screens
        if (!isSmallMobile) {
            setIsCollapsed(false);
            return;
        }

        // Auto-collapse after timeout
        const startCollapseTimer = () => {
            if (collapseTimeoutRef.current) {
                clearTimeout(collapseTimeoutRef.current);
            }
            collapseTimeoutRef.current = setTimeout(() => {
                if (!isHovering && !isCollapsed) {
                    setIsCollapsed(true);
                }
            }, 3000); // Collapse after 3 seconds of inactivity
        };

        // When not collapsed or hovering, start the timer
        if (!isCollapsed || isHovering) {
            startCollapseTimer();
        }

        return () => {
            if (collapseTimeoutRef.current) {
                clearTimeout(collapseTimeoutRef.current);
            }
        };
    }, [isSmallMobile, isCollapsed, isHovering, resetCollapseTimer]);

    // Handler for sidebar content area mouse enter/leave
    const handleMouseEnter = useCallback(() => {
        setIsHovering(true);
        setIsCollapsed(false);
    }, []);

    const handleMouseLeave = useCallback(() => {
        setIsHovering(false);
        // Restart collapse timer when mouse leaves
        if (isSmallMobile) {
            if (collapseTimeoutRef.current) {
                clearTimeout(collapseTimeoutRef.current);
            }
            collapseTimeoutRef.current = setTimeout(() => {
                setIsCollapsed(true);
            }, 3000);
        }
    }, [isSmallMobile]);

    // Handler for trigger area click
    const handleTriggerClick = useCallback(() => {
        setIsCollapsed(false);
    }, []);

    const handleButtonClick = (buttonName: "character" | "inventory" | "notes" | "combat" | "skills" | "party" | 'mods') => {
        if (buttonName !== null && buttonName !== 'mods' && buttonName !== activePage) {
            setActivePage(buttonName as "character" | "inventory" | "notes" | "combat" | "skills" | "party");
        }
        resetCollapseTimer();
    };

    const handleModsClick = (event: React.MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
        resetCollapseTimer();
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
        resetCollapseTimer();
    };

    const handleModifyValuesClick = () => {
        setIsModalOpen(true);
        handleClose();
        resetCollapseTimer();
    };

    const handleDeleteCharacterClick = () => {
        setIsDeleteModalOpen(true);
        handleClose();
        resetCollapseTimer();
    };

    const handleModalClose = () => {
        setIsModalOpen(false);
        resetCollapseTimer();
    };

    const handleDeleteModalClose = () => {
        setIsDeleteModalOpen(false);
        resetCollapseTimer();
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
            resetCollapseTimer();
        } catch (error) {
            console.error("Error deleting character:", error);
        }
    };

    const openDelevelModal = () => {
        setLevelsToDelevel("1"); // Reset to default when opening
        setIsDelevelModalOpen(true);
        // We can keep the main modify modal open or close it.
        // Let's keep it open for now, user can close it manually if they de-level.
    };

    const closeDelevelModal = () => {
        setIsDelevelModalOpen(false);
    };

    const handleConfirmDelevel = () => {
        const numLevels = parseInt(levelsToDelevel);
        if (isNaN(numLevels) || numLevels <= 0 || numLevels >= (character?.level || 1)) {
            // TODO: Add some user feedback here - e.g., a snackbar or alert inside the modal
            alert("Invalid number of levels to de-level. Must be at least 1 and less than current level.");
            return;
        }

        if (!character) {
            alert("No active character found.");
            return;
        }

        console.log(`Attempting to de-level by ${numLevels} levels.`);
        const updatedCharacter = processDelevel(character, numLevels);
        setCharacter(updatedCharacter); // Update character in context
        
        // Optionally, trigger a save immediately after de-leveling
        // Ensure context is updated before saving
        saveCharacter().then(() => {
            console.log("Character saved after de-leveling.");
        }).catch(err => {
            console.error("Error saving character after de-leveling:", err);
        });

        closeDelevelModal();
        // setIsModalOpen(false); // Optionally close the main modify modal as well
        alert(`Character de-leveled by ${numLevels} levels. Review changes and save if necessary.`);
    };

    // Commented out for future use
    // const handlePartyClick = useCallback(() => {
    //     onPageChange("party");
    //     setSelectedMenuItem("party");
    // }, [onPageChange]);

    const AccordionSx = { mt: 2, '&:last-child': { mb: 2 } };

    return (
        <>
            {/* Visible trigger when sidebar is collapsed */}
            {isSmallMobile && isCollapsed && (
                <Box 
                    ref={triggerRef}
                    role="button"
                    tabIndex={0}
                    onClick={handleTriggerClick}
                    onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleTriggerClick(); } }}
                    aria-label="Expand sidebar"
                    className="sidebar-trigger"
                    sx={{
                        position: 'fixed',
                        top: 0,
                        [side]: 0,
                        width: '16px', // Smaller width for minimal footprint
                        height: '100%',
                        cursor: 'pointer',
                        backgroundColor: 'transparent',
                    }}
                >
                    {/* Second arrow indicator */}
                    <span className="second-arrow">›</span>
                </Box>
            )}
            
            <Box 
                component="nav"
                aria-label="Character page sections"
                className={`character-sidebar ${isMobile ? 'mobile-sidebar' : ''} ${isSmallMobile ? 'small-mobile-sidebar' : ''} ${isCollapsed ? 'collapsed' : ''}`}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                onClick={resetCollapseTimer}
                onTouchStart={isCollapsed ? handleTriggerClick : resetCollapseTimer}
                sx={{
                    position: 'fixed',
                    top: 'calc(50% + 32px)', // Add half the navbar height to center in the remaining space
                    transform: 'translateY(-50%)',
                    [side]: isCollapsed ? `-${isSmallMobile ? '32px' : '50px'}` : '0', // Leave 6px visible when collapsed
                    display: 'flex',
                    flexDirection: 'column',
                    gap: isMobile ? '10px' : '30px',
                    overflowY: 'auto',
                    maxHeight: 'calc(100vh - 104px)', // 40px + 64px for navbar
                    padding: isMobile ? '10px 0' : '20px 0',
                    zIndex: 1000, // Lower than navbar
                    transition: 'right 0.3s ease, left 0.3s ease',
                    backgroundColor: 'transparent',
                    boxShadow: 'none',
                    '&::-webkit-scrollbar': {
                        width: isMobile ? '3px' : '6px',
                    },
                    '&::-webkit-scrollbar-thumb': {
                        backgroundColor: 'var(--ws-scrollbar-thumb)',
                        borderRadius: '3px',
                    },
                    '&::-webkit-scrollbar-track': {
                        backgroundColor: 'var(--ws-scrollbar-track)',
                    },
                    '@media (max-height: 600px)': {
                        gap: '8px',
                        maxHeight: 'calc(100vh - 84px)', // 20px + 64px for navbar
                        padding: '8px 0',
                    },
                    '@media (max-width: 600px)': {
                        top: 'calc(50% + 28px)', // Adjust for smaller navbar on mobile
                        maxHeight: 'calc(100vh - 76px)', // 20px + 56px for navbar
                    },
                }}>
                
                {/* Toggle button for small mobile */}
                {isSmallMobile && !isCollapsed && (
                    <IconButton 
                        className="sidebar-collapse-toggle"
                        onClick={() => setIsCollapsed(true)}
                        size="small"
                        sx={{
                            position: 'absolute',
                            top: 0,
                            [side === 'right' ? 'left' : 'right']: '-20px',
                            width: '20px',
                            height: '20px',
                            padding: 0,
                            backgroundColor: 'var(--ws-sidebar-bg)',
                            color: theme.palette.mode === 'dark' 
                                ? 'var(--ws-sidebar-text)' 
                                : undefined,
                            borderRadius: side === 'right' ? '50% 0 0 50%' : '0 50% 50% 0',
                            boxShadow: '0 1px 3px var(--ws-shadow-light)',
                            '&:hover': {
                                backgroundColor: 'var(--ws-surface-hover)',
                            }
                        }}
                    >
                        {side === 'right' ? <FaChevronRight size={12} /> : <FaChevronLeft size={12} />}
                    </IconButton>
                )}
            
                {/* Display save feedback */}
                {saveSuccess !== null && (
                    <Box sx={{
                        position: 'fixed',
                        bottom: '10px',
                        [side]: isMobile ? '50px' : '80px',
                        backgroundColor: saveSuccess ? 'success.main' : 'error.main',
                        color: 'white',
                        padding: isMobile ? '3px 6px' : '5px 10px',
                        fontSize: isMobile ? '0.75rem' : '0.875rem',
                        borderRadius: '4px',
                        zIndex: 1001,
                    }}>
                        {saveSuccess ? 'Saved!' : 'Save failed!'}
                    </Box>
                )}
                
                <Tooltip title="Character" placement={side === 'right' ? 'left' : 'right'}>
                    <IconButton 
                        aria-label="Character"
                        sx={buttonStyle(activePage === 'character')} 
                        onClick={() => handleButtonClick('character')}
                        size={isMobile ? 'small' : 'medium'}
                    > 
                        <GiBarbute aria-hidden="true" />
                    </IconButton>
                </Tooltip>
                <Tooltip title="Inventory" placement={side === 'right' ? 'left' : 'right'}>
                    <IconButton 
                        aria-label="Inventory"
                        sx={buttonStyle(activePage === 'inventory')} 
                        onClick={() => handleButtonClick('inventory')}
                        size={isMobile ? 'small' : 'medium'}
                    > 
                        <GiKnapsack aria-hidden="true" />
                    </IconButton>
                </Tooltip>
                <Tooltip title="Notes" placement={side === 'right' ? 'left' : 'right'}>
                    <IconButton 
                        aria-label="Notes"
                        sx={buttonStyle(activePage === 'notes')} 
                        onClick={() => handleButtonClick('notes')}
                        size={isMobile ? 'small' : 'medium'}
                    > 
                        <GiScrollQuill aria-hidden="true" />
                    </IconButton>
                </Tooltip>
                <Tooltip title="Combat" placement={side === 'right' ? 'left' : 'right'}>
                    <IconButton 
                        aria-label="Combat"
                        sx={buttonStyle(activePage === 'combat')} 
                        onClick={() => handleButtonClick('combat')}
                        size={isMobile ? 'small' : 'medium'}
                    > 
                        <GiCrossedSwords aria-hidden="true" />
                    </IconButton>
                </Tooltip>
                <Tooltip title="Skills" placement={side === 'right' ? 'left' : 'right'}>
                    <IconButton 
                        aria-label="Skills"
                        sx={buttonStyle(activePage === 'skills')} 
                        onClick={() => handleButtonClick('skills')}
                        size={isMobile ? 'small' : 'medium'}
                    > 
                        <GiInspiration aria-hidden="true" />
                    </IconButton>
                </Tooltip>
                <Tooltip title="Party" placement={side === 'right' ? 'left' : 'right'}>
                    <IconButton 
                        aria-label="Party"
                        sx={buttonStyle(activePage === 'party')} 
                        onClick={() => handleButtonClick('party')}
                        size={isMobile ? 'small' : 'medium'}
                    > 
                        <FaUsers aria-hidden="true" />
                    </IconButton>
                </Tooltip>
                <Tooltip title="Settings" placement={side === 'right' ? 'left' : 'right'}>
                    <IconButton 
                        aria-label="Settings"
                        sx={buttonStyle(false)} // Always false to not show active state
                        onClick={handleModsClick}
                        size={isMobile ? 'small' : 'medium'}
                    > 
                        <FaCog aria-hidden="true" />
                    </IconButton>
                </Tooltip>
                <Menu
                    anchorEl={anchorEl}
                    open={Boolean(anchorEl)}
                    onClose={handleClose}
                    PaperProps={{
                        sx: {
                            fontSize: isMobile ? '0.85rem' : 'inherit',
                        }
                    }}
                >
                    <MenuItem onClick={handleSaveClick}>
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <FaSave style={{ marginRight: '8px', fontSize: isMobile ? '14px' : '16px' }} />
                            Save Character
                        </Box>
                    </MenuItem>
                    <MenuItem onClick={handleModifyValuesClick}>
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <FaEdit style={{ marginRight: '8px', fontSize: isMobile ? '14px' : '16px' }} />
                            Modify Values
                        </Box>
                    </MenuItem>
                    <MenuItem onClick={() => { handleClose(); setIsShareStatsModalOpen(true); }}>
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <FaShareAlt style={{ marginRight: '8px', fontSize: isMobile ? '14px' : '16px' }} />
                            Share Stats with GM
                        </Box>
                    </MenuItem>
                    <MenuItem 
                        onClick={handleDeleteCharacterClick}
                        sx={{ color: 'error.dark' }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <FaTrashAlt style={{ marginRight: '8px', fontSize: isMobile ? '14px' : '16px' }} />
                            Delete Character
                        </Box>
                    </MenuItem>
                </Menu>
                <Modal
                    open={isModalOpen}
                    onClose={handleModalClose}
                    aria-labelledby="modify-values-title"
                >
                    <Box sx={{ 
                        position: 'absolute', 
                        top: '50%', 
                        left: '50%', 
                        transform: 'translate(-50%, -50%)', 
                        width: isMobile ? '90vw' : '60vw', 
                        maxWidth: '800px',
                        maxHeight: '90vh',
                        bgcolor: 'var(--ws-modal-bg)', 
                        boxShadow: 24, 
                        p: isMobile ? 2 : 3,
                        borderRadius: 2,
                        display: 'flex',
                        flexDirection: 'column'
                    }}>
                        <Typography id="modify-values-title" variant="h5" component="h2" gutterBottom sx={{ textAlign: 'center' }}>
                            Modify Character Values
                        </Typography>
                        <Box sx={{ overflowY: 'auto', flexGrow: 1 }}> {/* Scrollable content area */}
                            <Accordion sx={AccordionSx}>
                                <AccordionSummary expandIcon={<FaArrowCircleDown />}>
                                    <Typography>Base Stats</Typography>
                                </AccordionSummary>
                                <AccordionDetails>
                                    <CharacterModifiersBase character={character} setCharacter={setCharacter} />
                                </AccordionDetails>
                            </Accordion>
                            <Accordion sx={AccordionSx}>
                                <AccordionSummary expandIcon={<FaArrowCircleDown />}>
                                    <Typography>Words</Typography>
                                </AccordionSummary>
                                <AccordionDetails>
                                    <CharacterModifiersWords character={character} setCharacter={setCharacter} />
                                </AccordionDetails>
                            </Accordion>
                            <Accordion sx={AccordionSx}>
                                <AccordionSummary expandIcon={<FaArrowCircleDown />}>
                                    <Typography>Growth Stats</Typography>
                                </AccordionSummary>
                                <AccordionDetails>
                                    <CharacterModifiersGrowth character={character} setCharacter={setCharacter} />
                                </AccordionDetails>
                            </Accordion>
                            <Accordion sx={AccordionSx}>
                                <AccordionSummary expandIcon={<FaArrowCircleDown />}>
                                    <Typography>Other Modifiers</Typography>
                                </AccordionSummary>
                                <AccordionDetails>
                                    <CharacterModifiersOther character={character} setCharacter={setCharacter} />
                                </AccordionDetails>
                            </Accordion>
                        </Box>
                        {/* De-level Button Area */}
                        <Box sx={{ mt: 2, p: 2, borderTop: '1px solid grey' }}>
                            <Button 
                                variant="outlined"
                                color="warning"
                                onClick={openDelevelModal} 
                                fullWidth
                            >
                                De-level Character
                            </Button>
                        </Box>
                        <Button onClick={handleModalClose} sx={{ mt: 2 }}>Close</Button>
                    </Box>
                </Modal>

                {/* De-level Confirmation Modal */}
                <Modal open={isDelevelModalOpen} onClose={closeDelevelModal}>
                    <Box sx={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        width: isMobile ? '80vw' : '400px',
                        bgcolor: 'var(--ws-bg-input)',
                        boxShadow: 24,
                        p: 3,
                        borderRadius: 2,
                        textAlign: 'center'
                    }}>
                        <Typography variant="h6" component="h2" gutterBottom>
                            Confirm De-level
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            This is not a mechanic of the system but is instead added in case you accidentally level up too high for example. 
                            This action may be irreversible or have unintended consequences.
                        </Typography>
                        <TextField
                            label="Levels to De-level by"
                            type="number"
                            value={levelsToDelevel}
                            onChange={(e) => setLevelsToDelevel(e.target.value)}
                            InputProps={{ inputProps: { min: 1, max: (character?.level || 1) -1 } }} // Prevent de-leveling below 1
                            variant="outlined"
                            fullWidth
                            sx={{ mb: 2 }}
                        />
                        <Box sx={{ display: 'flex', justifyContent: 'space-around' }}>
                            <Button variant="outlined" onClick={closeDelevelModal}>Cancel</Button>
                            <Button variant="contained" color="error" onClick={handleConfirmDelevel}>
                                Confirm De-level
                            </Button>
                        </Box>
                    </Box>
                </Modal>

                <ShareStatsModal
                    open={isShareStatsModalOpen}
                    onClose={() => setIsShareStatsModalOpen(false)}
                    character={character}
                    setCharacter={setCharacter}
                />

                <Modal
                    open={isDeleteModalOpen}
                    onClose={handleDeleteModalClose}
                >
                    <Box sx={{ 
                        width: 400, 
                        margin: 'auto', 
                        mt: '20%', 
                        p: 2, 
                        backgroundColor: 'var(--ws-modal-bg)', 
                        color: 'var(--ws-text-primary)',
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
        </>
    );
};

export default SideBar;