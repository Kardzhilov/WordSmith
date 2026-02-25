import React, { useState, useContext, useEffect, useCallback, useRef } from 'react';
import { Box, IconButton, Menu, MenuItem, Modal, Accordion, AccordionSummary, AccordionDetails, Typography, Button, useTheme, useMediaQuery, TextField } from "@mui/material";
import { FaCog, FaArrowCircleDown, FaSave, FaEdit, FaTrashAlt, FaUsers, FaShareAlt } from 'react-icons/fa';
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

    // Revolver sidebar state
    const [drumAngle, setDrumAngle] = useState(0);
    const isDraggingRef = useRef(false);
    const drumAngleRef = useRef(0);
    drumAngleRef.current = drumAngle;
    const wheelCooldownRef = useRef(false);
    const revolverRef = useRef<HTMLDivElement>(null);
    const dragStartYRef = useRef(0);
    const dragStartAngleRef = useRef(0);
    const dragDistanceRef = useRef(0);
    const dragSensitivityRef = useRef(0);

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
                if (!isHovering && !isDraggingRef.current) {
                    setIsCollapsed(true);
                }
            }, 3000);
        }
    }, [isSmallMobile, isHovering]);

    // Revolver sidebar configuration
    const BUTTON_SIZE = isMobile ? (isSmallMobile ? 36 : 40) : 48;
    const RADIUS = isMobile ? (isSmallMobile ? 55 : 70) : 96;
    const CONTAINER_W = RADIUS + BUTTON_SIZE / 2 + 12;
    const SIDEBAR_ITEMS: ReadonlyArray<{
        key: 'character' | 'inventory' | 'notes' | 'combat' | 'skills' | 'party' | 'settings';
        Icon: React.ComponentType;
        label: string;
    }> = [
        { key: 'character', Icon: GiBarbute, label: 'Character' },
        { key: 'inventory', Icon: GiKnapsack, label: 'Inventory' },
        { key: 'notes', Icon: GiScrollQuill, label: 'Notes' },
        { key: 'combat', Icon: GiCrossedSwords, label: 'Combat' },
        { key: 'skills', Icon: GiInspiration, label: 'Skills' },
        { key: 'party', Icon: FaUsers, label: 'Party' },
        { key: 'settings', Icon: FaCog, label: 'Settings' },
    ];
    const ITEM_COUNT = SIDEBAR_ITEMS.length;
    const STEP = 360 / ITEM_COUNT;
    const DRAG_SENSITIVITY = STEP / (RADIUS * 0.9); // degrees per pixel of drag
    dragSensitivityRef.current = DRAG_SENSITIVITY;

    /** Compute visibility properties for a revolver item based on its angular distance from front */
    const getItemVisibility = useCallback((index: number) => {
        const effectiveAngle = ((index * STEP + drumAngle) % 360 + 360) % 360;
        const distFromFront = effectiveAngle > 180 ? 360 - effectiveAngle : effectiveAngle;
        const maxVisible = 85;
        const isVisible = distFromFront <= maxVisible;
        const t = Math.min(distFromFront / maxVisible, 1);
        // Label visibility: visible within 25° of the center (front = 0°)
        const labelMaxAngle = 25;
        const labelVisible = distFromFront <= labelMaxAngle;
        const labelT = Math.min(distFromFront / labelMaxAngle, 1);
        return {
            isVisible,
            opacity: isVisible ? 1 - t * t * 0.85 : 0,
            scale: isVisible ? 1 - t * 0.35 : 0.2,
            zIndex: Math.round(10 - (distFromFront / 180) * 10),
            labelOpacity: labelVisible ? 1 - labelT * labelT : 0,
        };
    }, [drumAngle, STEP]);

    /** Circular revolver-style button for the sidebar */
    const buttonStyle = (isActive: boolean) => ({
        width: BUTTON_SIZE,
        height: BUTTON_SIZE,
        minWidth: BUTTON_SIZE,
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: isActive
            ? 'primary.main'
            : 'var(--ws-sidebar-bg)',
        border: isActive ? '2px solid' : '1.5px solid',
        borderColor: isActive
            ? 'primary.dark'
            : 'var(--ws-border-strong)',
        boxShadow: isActive
            ? '0 3px 12px var(--ws-shadow-light)'
            : '0 1px 6px var(--ws-shadow-light)',
        padding: 0,
        '& svg': {
            fontSize: isMobile ? (isSmallMobile ? '1.1rem' : '1.25rem') : '1.5rem',
            color: isActive
                ? 'var(--ws-text-inverse)'
                : 'var(--ws-sidebar-text)',
        },
        // Override MUI hover — only border glow, no position shift
        '&:hover': {
            backgroundColor: isActive
                ? 'primary.main'
                : 'var(--ws-sidebar-bg)',
            borderColor: isActive
                ? 'primary.light'
                : 'var(--ws-sidebar-text)',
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

    const handleButtonClick = useCallback((buttonName: "character" | "inventory" | "notes" | "combat" | "skills" | "party" | 'mods') => {
        if (buttonName !== null && buttonName !== 'mods' && buttonName !== activePage) {
            setActivePage(buttonName as "character" | "inventory" | "notes" | "combat" | "skills" | "party");
        }
        resetCollapseTimer();
    }, [activePage, setActivePage, resetCollapseTimer]);

    const handleModsClick = useCallback((event: React.MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
        resetCollapseTimer();
    }, [resetCollapseTimer]);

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

    /** Handle scroll-wheel rotation on the revolver cylinder */
    const handleRevolverWheel = useCallback((e: WheelEvent) => {
        e.preventDefault();
        if (wheelCooldownRef.current) return;
        wheelCooldownRef.current = true;
        setTimeout(() => { wheelCooldownRef.current = false; }, 250);
        setDrumAngle(prev => prev + (e.deltaY > 0 ? STEP : -STEP));
        resetCollapseTimer();
    }, [STEP, resetCollapseTimer]);

    /** Start pointer drag — unified handler for mouse and touch */
    const handlePointerDown = useCallback((e: React.PointerEvent) => {
        isDraggingRef.current = true;
        dragStartYRef.current = e.clientY;
        dragStartAngleRef.current = drumAngleRef.current;
        dragDistanceRef.current = 0;
        revolverRef.current?.classList.add('is-dragging');
        resetCollapseTimer();
    }, [resetCollapseTimer]);

    /**
     * Document-level pointer tracking for drag.
     * Using document listeners instead of setPointerCapture so that
     * click events still reach child IconButton elements on desktop.
     */
    useEffect(() => {
        const onMove = (e: PointerEvent) => {
            if (!isDraggingRef.current) return;
            const deltaY = dragStartYRef.current - e.clientY;
            dragDistanceRef.current = Math.max(dragDistanceRef.current, Math.abs(deltaY));
            setDrumAngle(dragStartAngleRef.current + deltaY * dragSensitivityRef.current);
        };
        const onUp = () => {
            if (!isDraggingRef.current) return;
            isDraggingRef.current = false;
            revolverRef.current?.classList.remove('is-dragging');
        };
        document.addEventListener('pointermove', onMove);
        document.addEventListener('pointerup', onUp);
        document.addEventListener('pointercancel', onUp);
        return () => {
            document.removeEventListener('pointermove', onMove);
            document.removeEventListener('pointerup', onUp);
            document.removeEventListener('pointercancel', onUp);
        };
    }, []);

    /** Click handler that ignores drags — only fires if pointer barely moved */
    const handleItemClick = useCallback((
        item: typeof SIDEBAR_ITEMS[number],
        e: React.MouseEvent<HTMLElement>,
    ) => {
        if (dragDistanceRef.current > 5) return;
        if (item.key === 'settings') {
            handleModsClick(e);
        } else {
            handleButtonClick(item.key as 'character' | 'inventory' | 'notes' | 'combat' | 'skills' | 'party');
        }
    }, [handleModsClick, handleButtonClick]);

    // Attach wheel event listener with passive: false for preventDefault
    useEffect(() => {
        const el = revolverRef.current;
        if (!el) return;
        el.addEventListener('wheel', handleRevolverWheel, { passive: false });
        return () => el.removeEventListener('wheel', handleRevolverWheel);
    }, [handleRevolverWheel]);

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
                ref={revolverRef}
                component="nav"
                aria-label="Character page sections"
                className={`revolver-sidebar ${isCollapsed ? 'collapsed' : ''}`}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                onPointerDown={handlePointerDown}
                sx={{
                    position: 'fixed',
                    top: 0,
                    [side]: isCollapsed ? `${-CONTAINER_W}px` : 0,
                    width: CONTAINER_W,
                    height: '100vh',
                    zIndex: 1000,
                    transition: `${side} 0.3s ease`,
                    cursor: 'grab',
                    userSelect: 'none',
                    touchAction: 'none',
                }}>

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

                {/* Revolver anchor point at the screen edge, vertically centered */}
                <Box
                    className="revolver-anchor"
                    sx={{
                        position: 'absolute',
                        top: 'calc(50% + 32px)',
                        [side]: 0,
                        transform: 'translateY(-50%)',
                        width: 0,
                        height: 0,
                        '@media (max-width: 600px)': {
                            top: 'calc(50% + 28px)',
                        },
                    }}
                >
                    {/* Revolver items arranged in a half-circle */}
                    {SIDEBAR_ITEMS.map((item, i) => {
                        const vis = getItemVisibility(i);
                        const angleDeg = i * STEP + drumAngle;
                        const angleRad = (angleDeg * Math.PI) / 180;
                        const xSign = side === 'right' ? -1 : 1;
                        const x = xSign * RADIUS * Math.cos(angleRad);
                        const y = -RADIUS * Math.sin(angleRad);

                        return (
                            <Box
                                key={item.key}
                                className="revolver-item"
                                sx={{
                                    position: 'absolute',
                                    top: 0,
                                    left: 0,
                                    width: BUTTON_SIZE,
                                    height: BUTTON_SIZE,
                                    transform: `translate(calc(${x}px - 50%), calc(${y}px - 50%))`,
                                    opacity: vis.opacity,
                                    zIndex: vis.zIndex,
                                    pointerEvents: vis.isVisible ? 'auto' : 'none',
                                }}
                            >
                                <IconButton
                                    aria-label={item.label}
                                    disableRipple
                                    sx={{
                                        ...buttonStyle(activePage === item.key && (item.key as string) !== 'settings'),
                                        transform: `scale(${vis.scale})`,
                                        transformOrigin: 'center',
                                    }}
                                    onClick={(e: React.MouseEvent<HTMLElement>) => handleItemClick(item, e)}
                                    size={isMobile ? 'small' : 'medium'}
                                >
                                    <item.Icon aria-hidden="true" />
                                </IconButton>
                                {/* Text label between bubble and screen edge */}
                                {vis.labelOpacity > 0 && (
                                    <Box
                                        component="span"
                                        className="revolver-label"
                                        sx={{
                                            position: 'absolute',
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            ...(side === 'right'
                                                ? { left: '100%', ml: '6px' }
                                                : { right: '100%', mr: '6px' }),
                                            opacity: vis.labelOpacity,
                                            whiteSpace: 'nowrap',
                                            fontSize: isMobile ? '0.65rem' : '0.75rem',
                                            fontWeight: 600,
                                            letterSpacing: '0.02em',
                                            color: 'var(--ws-sidebar-text)',
                                            pointerEvents: 'none',
                                            userSelect: 'none',
                                        }}
                                    >
                                        {item.label}
                                    </Box>
                                )}
                            </Box>
                        );
                    })}
                </Box>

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