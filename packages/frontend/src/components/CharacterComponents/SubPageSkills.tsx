import React, { useContext, useState, useEffect } from 'react';
import {
    Box,
    Typography,
    Paper,
    Accordion,
    AccordionSummary,
    AccordionDetails,
    Button,
    Tooltip
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutlineOutlined';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { FaArrowsAlt } from 'react-icons/fa';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import speciesDataJson from '../../data/speciesStartStats.json';
import AddLearnedSkillModal from './AddLearnedSkillModal';
import ConfirmDeleteSkillModal from './ConfirmDeleteSkillModal';
import EditLearnedSkillModal from './EditLearnedSkillModal';
import WordPresets from './WordPresets';
import { SpeciesName, SpeciesStatsData, InheritedSkill as InheritedSkillType } from '../../types/speciesType'; // Assuming types are here
import { Character as CharacterType } from '../../types/Character'; // Assuming Character type includes learnedSkills
import logger from '../../utils/logger';
import ReviewBadge from '../common/ReviewBadge';
import RequestReviewButton from '../common/RequestReviewButton';
import ReviewNoteField from '../common/ReviewNoteField';
import { getReviewFor } from '../../logic/reviews';

// Type assertion for the imported JSON
const speciesData = speciesDataJson as SpeciesStatsData;

interface LearnedSkill {
    id?: string;
    name: string;
    description: string;
}

const SubPageSkills: React.FC = () => {
    const { character, setCharacter } = useContext(ActiveCharacterContext);
    const [isAddSkillModalOpen, setIsAddSkillModalOpen] = useState(false);
    const [isDeleteSkillModalOpen, setIsDeleteSkillModalOpen] = useState(false);
    const [isEditSkillModalOpen, setIsEditSkillModalOpen] = useState(false);
    const [skillToDelete, setSkillToDelete] = useState<{ index: number; name: string } | null>(null);
    const [skillToEdit, setSkillToEdit] = useState<{ index: number; skill: LearnedSkill } | null>(null);
    
    // Drag state
    const [draggedSkill, setDraggedSkill] = useState<number | null>(null);
    const [dragOverSkill, setDragOverSkill] = useState<number | null>(null);
    const [isDragging, setIsDragging] = useState(false);

    const typedCharacter = character as CharacterType;
    const currentSpecies = typedCharacter?.species as SpeciesName | undefined;
    const inheritedSkills: InheritedSkillType[] = (currentSpecies && speciesData[currentSpecies]?.inheritedSkills) || [];
    const learnedSkills: LearnedSkill[] = typedCharacter?.learnedSkills || [];

    // Effect to lock/unlock page scrolling during drag
    useEffect(() => {
        if (isDragging) {
            document.body.style.overflow = 'hidden';
            document.body.style.touchAction = 'none';
        } else {
            document.body.style.overflow = '';
            document.body.style.touchAction = '';
        }
        
        // Cleanup on unmount
        return () => {
            document.body.style.overflow = '';
            document.body.style.touchAction = '';
        };
    }, [isDragging]);

    const handleOpenAddSkillModal = () => setIsAddSkillModalOpen(true);
    const handleCloseAddSkillModal = () => setIsAddSkillModalOpen(false);

    const handleOpenDeleteSkillModal = (index: number, name: string) => {
        setSkillToDelete({ index, name });
        setIsDeleteSkillModalOpen(true);
    };
    const handleCloseDeleteSkillModal = () => {
        setSkillToDelete(null);
        setIsDeleteSkillModalOpen(false);
    };

    const handleOpenEditSkillModal = (index: number, skill: LearnedSkill) => {
        setSkillToEdit({ index, skill });
        setIsEditSkillModalOpen(true);
    };
    const handleCloseEditSkillModal = () => {
        setSkillToEdit(null);
        setIsEditSkillModalOpen(false);
    };

    // Drag handlers for skills
    const handleSkillDragStart = (index: number, e: React.DragEvent<HTMLDivElement>) => {
        logger.debug('Skill drag start:', index);
        setDraggedSkill(index);
        setIsDragging(true);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', index.toString());
    };

    const handleSkillDragOver = (index: number, e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setDragOverSkill(index);
    };

    const handleSkillDrop = (index: number, e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        logger.debug('Skill drop:', draggedSkill, '->', index);
        if (draggedSkill !== null && draggedSkill !== index) {
            handleReorderSkills(draggedSkill, index);
        }
        setDraggedSkill(null);
        setDragOverSkill(null);
        setIsDragging(false);
    };

    const handleSkillDragEnd = () => {
        logger.debug('Skill drag end');
        setDraggedSkill(null);
        setDragOverSkill(null);
        setIsDragging(false);
    };

    // Touch event handlers for mobile
    const handleTouchStart = (index: number, e: React.TouchEvent) => {
        logger.debug('Skill touch start:', index);
        setDraggedSkill(index);
        setIsDragging(true);
        e.stopPropagation();
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (draggedSkill === null) return;
        e.preventDefault(); // Prevent scrolling
        
        // Find which skill we're hovering over
        const elementAtPoint = document.elementFromPoint(e.touches[0].clientX, e.touches[0].clientY);
        if (elementAtPoint) {
            const accordion = elementAtPoint.closest('[data-skill-index]');
            if (accordion) {
                const index = parseInt(accordion.getAttribute('data-skill-index') || '-1');
                if (index >= 0 && index !== draggedSkill) {
                    setDragOverSkill(index);
                }
            }
        }
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        logger.debug('Skill touch end');
        if (draggedSkill !== null && dragOverSkill !== null && draggedSkill !== dragOverSkill) {
            handleReorderSkills(draggedSkill, dragOverSkill);
        }
        setDraggedSkill(null);
        setDragOverSkill(null);
        setIsDragging(false);
        e.stopPropagation();
    };

    const handleAddSkill = (name: string, description: string) => {
        const newId = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
        const newSkill = { id: newId, name, description };
        setCharacter(prevChar => {
            const charToUpdate = prevChar as CharacterType;
            const updatedLearnedSkills = [...(charToUpdate.learnedSkills || []), newSkill];
            return { ...charToUpdate, learnedSkills: updatedLearnedSkills } as CharacterType;
        });
        handleCloseAddSkillModal();
    };

    const handleEditSkill = (name: string, description: string) => {
        if (skillToEdit === null) return;
        setCharacter(prevChar => {
            const charToUpdate = prevChar as CharacterType;
            const updatedLearnedSkills = [...(charToUpdate.learnedSkills || [])];
            const existing = updatedLearnedSkills[skillToEdit.index];
            updatedLearnedSkills[skillToEdit.index] = { ...(existing ?? {}), id: existing?.id, name, description };
            return { ...charToUpdate, learnedSkills: updatedLearnedSkills } as CharacterType;
        });
        handleCloseEditSkillModal();
    };

    const handleReorderSkills = (sourceIndex: number, destinationIndex: number) => {
        setCharacter(prevChar => {
            const charToUpdate = prevChar as CharacterType;
            const updatedLearnedSkills = [...(charToUpdate.learnedSkills || [])];
            const [removed] = updatedLearnedSkills.splice(sourceIndex, 1);
            updatedLearnedSkills.splice(destinationIndex, 0, removed);
            return { ...charToUpdate, learnedSkills: updatedLearnedSkills } as CharacterType;
        });
    };

    const confirmDeleteLearnedSkill = () => {
        if (skillToDelete === null) return;
        const index = skillToDelete.index;
        setCharacter(prevChar => {
            const charToUpdate = prevChar as CharacterType;
            const updatedLearnedSkills = [...(charToUpdate.learnedSkills || [])];
            updatedLearnedSkills.splice(index, 1);
            return { ...charToUpdate, learnedSkills: updatedLearnedSkills } as CharacterType;
        });
        handleCloseDeleteSkillModal();
    };

    if (!typedCharacter) {
        return (
            <Box sx={{ p: 3, textAlign: 'center' }}>
                <Typography variant="h6">Loading character data...</Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ p: { xs: 1, sm: 2, md: 3 }, maxWidth: '1000px', margin: 'auto' }}>
            {/* Inherited Skills Section */}
            <Paper elevation={2} sx={{ mb: 4, p: { xs: 2, sm: 3 } }}>
                <Typography variant="h4" component="h2" gutterBottom sx={{ textAlign: 'center', mb: 2 }}>
                    Inherited Skills ({currentSpecies || 'N/A'})
                </Typography>
                {inheritedSkills.length > 0 ? (
                    inheritedSkills.map((skill, index) => (
                        <Accordion key={`inherited-${index}`} defaultExpanded={index === 0}>
                            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                                <Typography variant="h6">{skill.name}</Typography>
                            </AccordionSummary>
                            <AccordionDetails>
                                <Typography sx={{ whiteSpace: 'pre-line' }}>{skill.description}</Typography>
                            </AccordionDetails>
                        </Accordion>
                    ))
                ) : (
                    <Typography sx={{ textAlign: 'center', fontStyle: 'italic', color: 'text.secondary' }}>
                        No inherited skills found for this species or species not selected.
                    </Typography>
                )}
            </Paper>

            {/* Word Presets Section — above Learned Skills */}
            <WordPresets character={typedCharacter} setCharacter={setCharacter} />

            {/* Learned Skills Section */}
            <Paper elevation={2} sx={{ p: { xs: 2, sm: 3 } }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h4" component="h2">
                        Learned Skills
                    </Typography>
                    <Button
                        variant="contained"
                        startIcon={<AddCircleOutlineIcon />}
                        onClick={handleOpenAddSkillModal}
                        size="medium"
                    >
                        Add Skill
                    </Button>
                </Box>
                {learnedSkills.length > 0 ? (
                    learnedSkills.map((skill, index) => (
                        <Accordion 
                            key={`learned-${index}`} 
                            sx={{ 
                                mb: learnedSkills.length - 1 === index ? 0 : 1,
                                ...(draggedSkill === index && { opacity: 0.5 }),
                                ...(dragOverSkill === index && draggedSkill !== index && { 
                                    borderLeft: '4px solid var(--ws-primary-dark)' 
                                })
                            }}
                            onDragOver={(e) => handleSkillDragOver(index, e)}
                            onDrop={(e) => handleSkillDrop(index, e)}
                            data-skill-index={index}
                        >
                            <AccordionSummary 
                                expandIcon={<ExpandMoreIcon />} 
                                sx={{ 
                                    '.MuiAccordionSummary-content': { alignItems: 'center', justifyContent: 'space-between' },
                                }}
                            >
                                <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                                    {/* Drag handle */}
                                    <Tooltip title="Drag to reorder">
                                        <Box
                                            draggable
                                            onDragStart={(e) => handleSkillDragStart(index, e)}
                                            onDragEnd={handleSkillDragEnd}
                                            onTouchStart={(e) => handleTouchStart(index, e)}
                                            onTouchMove={handleTouchMove}
                                            onTouchEnd={handleTouchEnd}
                                            sx={{ 
                                                mr: 1,
                                                cursor: 'grab',
                                                '&:active': { cursor: 'grabbing' },
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                padding: '4px',
                                                borderRadius: '50%',
                                                '&:hover': {
                                                    backgroundColor: 'action.hover'
                                                }
                                            }}
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <FaArrowsAlt size={16} />
                                        </Box>
                                    </Tooltip>
                                    <Typography variant="h6" sx={{ flexGrow: 1 }}>
                                        {skill.name}
                                    </Typography>
                                    <Box sx={{ mr: 1 }}>
                                        <ReviewBadge review={getReviewFor(typedCharacter.reviewRequests, 'LEARNED_SKILL', skill.id)} />
                                    </Box>
                                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                        <Tooltip title="Edit Skill">
                                            <Box
                                                component="div"
                                                aria-label="edit learned skill"
                                                onClick={(event) => { 
                                                    event.stopPropagation();
                                                    handleOpenEditSkillModal(index, skill); 
                                                }}
                                                sx={{ 
                                                    mr: 1,
                                                    cursor: 'pointer',
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    padding: '4px',
                                                    borderRadius: '50%',
                                                    '&:hover': {
                                                        backgroundColor: 'action.hover'
                                                    }
                                                }}
                                            >
                                                <EditIcon fontSize="small" />
                                            </Box>
                                        </Tooltip>
                                        <Tooltip title="Delete Skill">
                                            <Box
                                                component="div"
                                                aria-label="delete learned skill"
                                                onClick={(event) => { 
                                                    event.stopPropagation();
                                                    handleOpenDeleteSkillModal(index, skill.name); 
                                                }}
                                                sx={{ 
                                                    cursor: 'pointer',
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    padding: '4px',
                                                    borderRadius: '50%',
                                                    '&:hover': {
                                                        backgroundColor: 'action.hover'
                                                    }
                                                }}
                                            >
                                                <DeleteIcon fontSize="small" />
                                            </Box>
                                        </Tooltip>
                                    </Box>
                                </Box>
                            </AccordionSummary>
                            <AccordionDetails>
                                <Typography sx={{ whiteSpace: 'pre-line', color: 'text.secondary' }}>
                                    {skill.description || 'No description provided.'}
                                </Typography>
                                <Box sx={{ mt: 1 }}>
                                    <RequestReviewButton
                                        character={typedCharacter}
                                        itemType="LEARNED_SKILL"
                                        itemKey={skill.id}
                                        onReviewsUpdated={reviews => setCharacter(prev => ({ ...(prev as CharacterType), reviewRequests: reviews }))}
                                    />
                                </Box>
                                <ReviewNoteField review={getReviewFor(typedCharacter.reviewRequests, 'LEARNED_SKILL', skill.id)} />
                            </AccordionDetails>
                        </Accordion>
                    ))
                ) : (
                    <Typography sx={{ textAlign: 'center', fontStyle: 'italic', color: 'text.secondary', mt: 2 }}>
                        No skills learned yet. Click 'Add Skill' to get started!
                    </Typography>
                )}
            </Paper>

            <AddLearnedSkillModal
                open={isAddSkillModalOpen}
                onClose={handleCloseAddSkillModal}
                onAddSkill={handleAddSkill}
            />

            <EditLearnedSkillModal
                open={isEditSkillModalOpen}
                onClose={handleCloseEditSkillModal}
                onSaveSkill={handleEditSkill}
                skill={skillToEdit?.skill || null}
            />

            {skillToDelete && (
                <ConfirmDeleteSkillModal
                    open={isDeleteSkillModalOpen}
                    onClose={handleCloseDeleteSkillModal}
                    onConfirm={confirmDeleteLearnedSkill}
                    skillName={skillToDelete.name}
                />
            )}
        </Box>
    );
};

export default SubPageSkills; 