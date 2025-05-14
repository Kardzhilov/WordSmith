import React, { useContext, useState } from 'react';
import {
    Box,
    Typography,
    Paper,
    Accordion,
    AccordionSummary,
    AccordionDetails,
    Button,
    List,
    ListItem,
    ListItemText,
    Divider,
    IconButton,
    Tooltip
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import DeleteIcon from '@mui/icons-material/Delete';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import speciesDataJson from '../../data/speciesStartStats.json';
import AddLearnedSkillModal from './AddLearnedSkillModal';
import ConfirmDeleteSkillModal from './ConfirmDeleteSkillModal';
import { SpeciesName, SpeciesStatsData, InheritedSkill as InheritedSkillType } from '../../types/speciesType'; // Assuming types are here
import { Character as CharacterType } from '../../types/Character'; // Assuming Character type includes learnedSkills

// Type assertion for the imported JSON
const speciesData = speciesDataJson as SpeciesStatsData;

interface LearnedSkill {
    name: string;
    description: string;
}

const SubPageSkills: React.FC = () => {
    const { character, setCharacter } = useContext(ActiveCharacterContext);
    const [isAddSkillModalOpen, setIsAddSkillModalOpen] = useState(false);
    const [isDeleteSkillModalOpen, setIsDeleteSkillModalOpen] = useState(false);
    const [skillToDelete, setSkillToDelete] = useState<{ index: number; name: string } | null>(null);

    const typedCharacter = character as CharacterType;
    const currentSpecies = typedCharacter?.species as SpeciesName | undefined;
    const inheritedSkills: InheritedSkillType[] = (currentSpecies && speciesData[currentSpecies]?.inheritedSkills) || [];
    const learnedSkills: LearnedSkill[] = typedCharacter?.learnedSkills || [];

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

    const handleAddSkill = (name: string, description: string) => {
        const newSkill = { name, description };
        setCharacter(prevChar => {
            const charToUpdate = prevChar as CharacterType;
            const updatedLearnedSkills = [...(charToUpdate.learnedSkills || []), newSkill];
            return { ...charToUpdate, learnedSkills: updatedLearnedSkills } as CharacterType;
        });
        handleCloseAddSkillModal();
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
                        <Accordion key={`learned-${index}`} sx={{ mb: learnedSkills.length -1 === index ? 0 : 1}}>
                            <AccordionSummary 
                                expandIcon={<ExpandMoreIcon />} 
                                sx={{ 
                                    '.MuiAccordionSummary-content': { alignItems: 'center', justifyContent: 'space-between' },
                                }}
                            >
                                <Typography variant="h6">{skill.name}</Typography>
                                <Tooltip title="Delete Skill">
                                    <IconButton 
                                        aria-label="delete learned skill"
                                        onClick={(event) => { 
                                            event.stopPropagation();
                                            handleOpenDeleteSkillModal(index, skill.name); 
                                        }}
                                        size="small"
                                        sx={{ ml: 1 }}
                                    >
                                        <DeleteIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                            </AccordionSummary>
                            <AccordionDetails>
                                <Typography sx={{ whiteSpace: 'pre-line', color: 'text.secondary' }}>
                                    {skill.description || 'No description provided.'}
                                </Typography>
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