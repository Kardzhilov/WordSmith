import React, { useState } from 'react';
import { 
  Box, 
  Typography, 
  Button, 
  TextField,
  Paper,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  SelectChangeEvent,
  Chip,
  FormGroup,
  FormControlLabel,
  Checkbox,
  List,
  ListItem,
  IconButton,
  Divider
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SwapVertIcon from '@mui/icons-material/SwapVert';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';
import CloseIcon from '@mui/icons-material/Close';
import { Quest } from '../../types/Party';
import { useParty } from '../contexts/PartyContext';
import ConfirmDialog from '../common/ConfirmDialog';
import logger from '../../utils/logger';

const PartyQuests: React.FC = () => {
  const { party, addPartyQuest, updatePartyQuest, deletePartyQuest, partySaveInProgress } = useParty();
  const [showAddForm, setShowAddForm] = useState(false);
  const [questTitle, setQuestTitle] = useState('');
  const [questDescription, setQuestDescription] = useState('');
  const [questRank, setQuestRank] = useState<'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S'>('F');
  const [questReward, setQuestReward] = useState('');
  const [questPoints, setQuestPoints] = useState(1);
  const [localError, setLocalError] = useState<string | null>(null);
  const [hideCompleted, setHideCompleted] = useState(false);
  const [hideFailed, setHideFailed] = useState(false);
  
  // Editing state
  const [editingQuestId, setEditingQuestId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [questPendingDelete, setQuestPendingDelete] = useState<{ id: string; title: string } | null>(null);
  
  // Sorting state
  const [sortBy, setSortBy] = useState<'chronological' | 'rank' | 'alphabetical' | 'status' | 'reward'>('chronological');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  
  // Reset form state
  const resetForm = () => {
    setQuestTitle('');
    setQuestDescription('');
    setQuestRank('F');
    setQuestReward('');
    setQuestPoints(1);
    setLocalError(null);
  };
  
  // Handle form submission for adding a new quest
  const handleAddQuest = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!questTitle.trim()) {
      setLocalError('Quest title is required');
      return;
    }
    
    try {
      await addPartyQuest(questTitle.trim(), questDescription.trim(), questRank, questReward.trim(), questPoints);
      resetForm();
      setShowAddForm(false);
    } catch (err) {
      logger.error('Error adding quest:', err);
      setLocalError('Failed to add quest. Please try again.');
    }
  };
  
  // Handle status change for a quest
  const handleStatusChange = async (questId: string, e: SelectChangeEvent<string>) => {
    const newStatus = e.target.value as 'active' | 'completed' | 'failed';
    try {
      await updatePartyQuest(questId, { status: newStatus });
    } catch (err) {
      logger.error('Error updating quest status:', err);
    }
  };
  
  // Handle rank change for a quest
  const handleRankChange = async (questId: string, e: SelectChangeEvent<string>) => {
    const newRank = e.target.value as 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
    try {
      await updatePartyQuest(questId, { rank: newRank });
    } catch (err) {
      logger.error('Error updating quest rank:', err);
    }
  };
  
  // Handle notes change for a quest
  const handleNotesChange = async (questId: string, notes: string) => {
    try {
      await updatePartyQuest(questId, { notes, updatedAt: new Date().toISOString() });
    } catch (err) {
      logger.error('Error updating quest notes:', err);
    }
  };
  
  // Handle reward change for a quest
  const handleRewardChange = async (questId: string, reward: string) => {
    try {
      await updatePartyQuest(questId, { reward, updatedAt: new Date().toISOString() });
    } catch (err) {
      logger.error('Error updating quest reward:', err);
    }
  };

  // Handle points change for a quest
  const handlePointsChange = async (questId: string, e: SelectChangeEvent<string>) => {
    const points = Number(e.target.value);
    try {
      await updatePartyQuest(questId, { points });
    } catch (err) {
      logger.error('Error updating quest points:', err);
    }
  };

  // Start editing a quest
  const startEditing = (quest: Quest) => {
    setEditingQuestId(quest.id);
    setEditTitle(quest.title);
    setEditDescription(quest.description);
  };

  // Cancel editing
  const cancelEditing = () => {
    setEditingQuestId(null);
    setEditTitle('');
    setEditDescription('');
  };

  // Save edited quest
  const saveEditing = async () => {
    if (!editingQuestId || !editTitle.trim()) return;
    try {
      await updatePartyQuest(editingQuestId, {
        title: editTitle.trim(),
        description: editDescription.trim(),
      });
      cancelEditing();
    } catch (err) {
      logger.error('Error saving quest edit:', err);
    }
  };

  // Delete a quest
  const handleDeleteQuest = (questId: string, questTitle: string) => {
    setQuestPendingDelete({ id: questId, title: questTitle });
  };

  const performQuestDelete = async () => {
    const target = questPendingDelete;
    setQuestPendingDelete(null);
    if (!target) return;
    try {
      await deletePartyQuest(target.id);
    } catch (err) {
      logger.error('Error deleting quest:', err);
    }
  };
  
  // Sort quests based on selected criteria and direction
  const sortQuests = (quests: Quest[]) => {
    const sorted = [...quests].sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'chronological':
          // Sort by creation date (createdAt field)
          comparison = new Date(a.createdAt || '').getTime() - new Date(b.createdAt || '').getTime();
          break;
          
        case 'rank': {
          // Sort by rank (S > A > B > C > D > E > F)
          const rankOrder = { 'S': 7, 'A': 6, 'B': 5, 'C': 4, 'D': 3, 'E': 2, 'F': 1 };
          comparison = (rankOrder[a.rank as keyof typeof rankOrder] || 0) - (rankOrder[b.rank as keyof typeof rankOrder] || 0);
          break;
        }
          
        case 'alphabetical':
          // Sort by quest title alphabetically
          comparison = a.title.localeCompare(b.title);
          break;
          
        case 'status': {
          // Sort by status (active > completed > failed)
          const statusOrder = { 'active': 3, 'completed': 2, 'failed': 1 };
          comparison = (statusOrder[a.status as keyof typeof statusOrder] || 0) - (statusOrder[b.status as keyof typeof statusOrder] || 0);
          break;
        }
          
        case 'reward':
          // Sort by reward alphabetically
          comparison = (a.reward || '').localeCompare(b.reward || '');
          break;
      }
      
      // Apply sort direction
      return sortDirection === 'desc' ? -comparison : comparison;
    });
    
    return sorted;
  };
  
  // Filter and sort quests based on selected filters and sort options
  const getFilteredAndSortedQuests = () => {
    if (!party?.quests) return [];
    
    // First filter
    const filtered = party.quests.filter(quest => {
      if (hideCompleted && quest.status === 'completed') return false;
      if (hideFailed && quest.status === 'failed') return false;
      return true;
    });
    
    // Then sort
    return sortQuests(filtered);
  };
  
  if (!party) {
    return null;
  }

  const filteredQuests = getFilteredAndSortedQuests();  return (
    <Box>
      <Box sx={{ 
        display: 'flex', 
        flexDirection: { xs: 'column', sm: 'row' },
        justifyContent: 'space-between', 
        alignItems: { xs: 'flex-start', sm: 'center' }, 
        mb: { xs: 1.5, sm: 2 },
        gap: { xs: 1, sm: 0 }
      }}>
        <Typography variant="h6" sx={{ fontSize: { xs: '1.1rem', sm: '1.25rem' } }}>
          Quests ({party.quests?.length || 0})
        </Typography>
        
        <Button 
          variant="outlined" 
          onClick={() => {
            setShowAddForm(!showAddForm);
            if (!showAddForm) {
              resetForm();
            }
          }}
          disabled={partySaveInProgress}
          size="small"
          sx={{ 
            alignSelf: { xs: 'flex-start', sm: 'auto' },
            py: { xs: 0.5, sm: 0.75 },
            fontSize: { xs: '0.8125rem', sm: '0.875rem' }
          }}
        >
          {showAddForm ? 'Cancel' : 'Add Quest'}
        </Button>
      </Box>
      
      <Box sx={{ mb: { xs: 2, sm: 3 } }}>
        <FormGroup row sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
          <Typography 
            variant="subtitle2" 
            sx={{ 
              mr: { xs: 1, sm: 2 }, 
              alignSelf: 'center', 
              fontSize: { xs: '0.8125rem', sm: '0.875rem' }
            }}
          >
            Filter:
          </Typography>
          <FormControlLabel
            control={
              <Checkbox 
                checked={hideCompleted}
                onChange={() => setHideCompleted(!hideCompleted)}
                color="primary"
                size="small"
              />
            }
            label={<Typography sx={{ fontSize: { xs: '0.8125rem', sm: '0.875rem' } }}>Hide Completed</Typography>}
          />
          <FormControlLabel
            control={
              <Checkbox 
                checked={hideFailed}
                onChange={() => setHideFailed(!hideFailed)}
                color="primary"
                size="small"
              />
            }
            label={<Typography sx={{ fontSize: { xs: '0.8125rem', sm: '0.875rem' } }}>Hide Failed</Typography>}
          />
          
          {/* Sorting Controls */}
          <Divider orientation="vertical" flexItem sx={{ mx: 1, display: { xs: 'none', sm: 'block' } }} />
          
          <Typography 
            variant="subtitle2" 
            sx={{ 
              mr: { xs: 1, sm: 2 }, 
              alignSelf: 'center', 
              fontSize: { xs: '0.8125rem', sm: '0.875rem' }
            }}
          >
            Sort by:
          </Typography>
          
          <FormControl size="small" sx={{ minWidth: 120, mr: 1 }}>
            <InputLabel sx={{ fontSize: '0.75rem' }}>Sort By</InputLabel>
            <Select
              value={sortBy}
              label="Sort By"
              onChange={(e) => setSortBy(e.target.value as 'chronological' | 'rank' | 'alphabetical' | 'status' | 'reward')}
              sx={{ fontSize: '0.75rem', height: '32px' }}
            >
              <MenuItem value="chronological">Date Created</MenuItem>
              <MenuItem value="rank">Rank</MenuItem>
              <MenuItem value="alphabetical">Title A-Z</MenuItem>
              <MenuItem value="status">Status</MenuItem>
              <MenuItem value="reward">Reward</MenuItem>
            </Select>
          </FormControl>
          
          <IconButton
            size="small"
            onClick={() => setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')}
            title={sortDirection === 'asc' ? 'Sort Descending' : 'Sort Ascending'}
            sx={{ p: 0.5 }}
          >
            <SwapVertIcon 
              sx={{ 
                fontSize: '1rem', 
                transform: sortDirection === 'desc' ? 'rotate(180deg)' : 'none',
                transition: 'transform 0.2s ease'
              }} 
            />
          </IconButton>
        </FormGroup>
      </Box>
      
      {showAddForm && (
        <Paper elevation={1} sx={{ p: 2, mb: 3 }}>
          <form onSubmit={handleAddQuest} className="quest-form">
            <Typography variant="subtitle1">Add New Quest</Typography>
            
            {localError && (
              <Typography color="error" variant="body2">
                {localError}
              </Typography>
            )}
            
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
              <Box sx={{ flex: "1 1 50%", minWidth: { xs: "100%", md: "50%" } }}>
                <TextField
                  label="Quest Title"
                  value={questTitle}
                  onChange={(e) => setQuestTitle(e.target.value)}
                  fullWidth
                  required
                  disabled={partySaveInProgress}
                />
              </Box>
              <Box sx={{ flex: "1 1 25%", minWidth: { xs: "100%", md: "25%" } }}>
                <FormControl fullWidth>
                  <InputLabel id="quest-rank-label">Rank</InputLabel>
                  <Select
                    labelId="quest-rank-label"
                    value={questRank}
                    label="Rank"
                    onChange={(e) => setQuestRank(e.target.value as 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S')}
                    disabled={partySaveInProgress}
                  >
                    <MenuItem value="F">F</MenuItem>
                    <MenuItem value="E">E</MenuItem>
                    <MenuItem value="D">D</MenuItem>
                    <MenuItem value="C">C</MenuItem>
                    <MenuItem value="B">B</MenuItem>
                    <MenuItem value="A">A</MenuItem>
                    <MenuItem value="S">S</MenuItem>
                  </Select>
                </FormControl>
              </Box>
              <Box sx={{ flex: "1 1 25%", minWidth: { xs: "100%", md: "25%" } }}>
                <TextField
                  label="Reward"
                  value={questReward}
                  onChange={(e) => setQuestReward(e.target.value)}
                  fullWidth
                  disabled={partySaveInProgress}
                />
              </Box>
              <Box sx={{ flex: "0 0 auto", minWidth: { xs: "100%", md: "100px" } }}>
                <FormControl fullWidth>
                  <InputLabel id="quest-points-label">Quest Points</InputLabel>
                  <Select
                    labelId="quest-points-label"
                    value={String(questPoints)}
                    label="Quest Points"
                    onChange={(e) => setQuestPoints(Number(e.target.value))}
                    disabled={partySaveInProgress}
                  >
                    {[1, 2, 3, 4, 5].map((v) => (
                      <MenuItem key={v} value={String(v)}>{v}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
              <Box sx={{ width: "100%" }}>
                <TextField
                  label="Quest Description"
                  value={questDescription}
                  onChange={(e) => setQuestDescription(e.target.value)}
                  fullWidth
                  multiline
                  rows={3}
                  disabled={partySaveInProgress}
                />
              </Box>
            </Box>
            
            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
              <Button 
                type="submit" 
                variant="contained" 
                color="primary"
                disabled={partySaveInProgress || !questTitle.trim()}
              >
                Add Quest
              </Button>
            </Box>
          </form>
        </Paper>
      )}
      
      {!party.quests || party.quests.length === 0 ? (
        <Typography variant="body2" color="textSecondary">
          No quests have been added yet. Click "Add Quest" to create your first party quest.
        </Typography>
      ) : filteredQuests.length === 0 ? (
        <Typography variant="body2" color="textSecondary">
          No quests match your current filters.
        </Typography>
      ) : (
        <List>
          {filteredQuests.map((quest) => (
            <ListItem key={quest.id} disableGutters className="quest-list-item" sx={{ px: 0 }}>
              <Accordion sx={{ width: '100%' }}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: { xs: 1.5, sm: 2 } }}>
                  <Box className="quest-header" sx={{ 
                    width: '100%', 
                    pr: 2, 
                    display: 'flex', 
                    flexDirection: { xs: 'column', sm: 'row' },
                    alignItems: { xs: 'flex-start', sm: 'center' },
                    gap: { xs: 0.5, sm: 0 }
                  }}>
                    {editingQuestId === quest.id ? (
                      <TextField
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        size="small"
                        variant="standard"
                        onClick={(e) => e.stopPropagation()}
                        sx={{ flexGrow: 1, mr: 1, fontSize: { xs: '0.9375rem', sm: '1rem' } }}
                        slotProps={{ input: { sx: { fontWeight: 'medium', fontSize: { xs: '0.9375rem', sm: '1rem' } } } }}
                        autoFocus
                      />
                    ) : (
                      <Typography 
                        variant="subtitle1" 
                        sx={{ 
                          flexGrow: 1, 
                          fontSize: { xs: '0.9375rem', sm: '1rem' },
                          fontWeight: 'medium'
                        }}
                      >
                        {quest.title}
                      </Typography>
                    )}
                    
                    <Box sx={{ 
                      display: 'flex', 
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 1
                    }}>
                      <Chip 
                        label={`Rank ${quest.rank}`} 
                        size="small" 
                        color={quest.rank === 'S' ? 'secondary' : 'default'}
                        sx={{ mr: 1, height: '24px', fontSize: '0.75rem' }}
                      />
                      
                      <FormControl size="small" sx={{ minWidth: { xs: '100px', sm: '120px' } }} onClick={(e) => e.stopPropagation()}>
                        <InputLabel id={`status-label-${quest.id}`} sx={{ fontSize: '0.75rem' }}>Status</InputLabel>
                        <Select
                          labelId={`status-label-${quest.id}`}
                          value={quest.status}
                          label="Status"
                          onChange={(e) => handleStatusChange(quest.id, e)}
                          sx={{ fontSize: '0.75rem', height: '32px' }}
                        >
                          <MenuItem value="active">Active</MenuItem>
                          <MenuItem value="completed">Completed</MenuItem>
                          <MenuItem value="failed">Failed</MenuItem>
                        </Select>
                      </FormControl>

                      {editingQuestId === quest.id ? (
                        <Box onClick={(e) => e.stopPropagation()} sx={{ display: 'flex', gap: 0.5 }}>
                          <IconButton size="small" onClick={saveEditing} disabled={!editTitle.trim() || partySaveInProgress} color="primary" aria-label="Save quest changes">
                            <SaveIcon fontSize="small" />
                          </IconButton>
                          <IconButton size="small" onClick={cancelEditing} aria-label="Cancel editing">
                            <CloseIcon fontSize="small" />
                          </IconButton>
                        </Box>
                      ) : (
                        <Box onClick={(e) => e.stopPropagation()} sx={{ display: 'flex', gap: 0.5 }}>
                          <IconButton size="small" onClick={() => startEditing(quest)} disabled={partySaveInProgress} aria-label="Edit quest">
                            <EditIcon fontSize="small" />
                          </IconButton>
                          <IconButton size="small" onClick={() => handleDeleteQuest(quest.id, quest.title)} disabled={partySaveInProgress} color="error" aria-label="Delete quest">
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Box>
                      )}
                    </Box>
                  </Box>
                </AccordionSummary>
                <AccordionDetails sx={{ px: { xs: 1.5, sm: 2 }, pt: 0 }}>
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: { xs: 1, sm: 2 } }}>
                    <Box sx={{ flex: "1 1 50%", minWidth: { xs: "100%", md: "50%" } }}>
                      {editingQuestId === quest.id ? (
                        <TextField
                          label="Description"
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          fullWidth
                          multiline
                          rows={3}
                          size="small"
                          slotProps={{
                            inputLabel: { sx: { fontSize: '0.75rem' } },
                            input: { sx: { fontSize: '0.8125rem' } }
                          }}
                        />
                      ) : (
                        <Typography 
                          variant="body2" 
                          sx={{ 
                            fontSize: { xs: '0.8125rem', sm: '0.875rem' }
                          }}
                        >
                          {quest.description || 'No description provided.'}
                        </Typography>
                      )}
                    </Box>
                    <Box sx={{ flex: "1 1 50%", minWidth: { xs: "100%", md: "50%" } }}>
                      <Box sx={{ mb: { xs: 1, sm: 2 } }}>
                        <FormControl fullWidth size="small">
                          <InputLabel id={`rank-label-${quest.id}`} sx={{ fontSize: '0.75rem' }}>Rank</InputLabel>
                          <Select
                            labelId={`rank-label-${quest.id}`}
                            value={quest.rank}
                            label="Rank"
                            onChange={(e) => handleRankChange(quest.id, e)}
                            sx={{ fontSize: '0.75rem' }}
                          >
                            <MenuItem value="F">F</MenuItem>
                            <MenuItem value="E">E</MenuItem>
                            <MenuItem value="D">D</MenuItem>
                            <MenuItem value="C">C</MenuItem>
                            <MenuItem value="B">B</MenuItem>
                            <MenuItem value="A">A</MenuItem>
                            <MenuItem value="S">S</MenuItem>
                          </Select>
                        </FormControl>
                      </Box>
                      
                      <TextField
                        label="Reward"
                        value={quest.reward}
                        onChange={(e) => handleRewardChange(quest.id, e.target.value)}
                        fullWidth
                        size="small"
                        placeholder="Quest reward..."
                        sx={{ mb: { xs: 1, sm: 2 }, fontSize: '0.8125rem' }}
                        slotProps={{
                          inputLabel: { sx: { fontSize: '0.75rem' } },
                          input: { sx: { fontSize: '0.8125rem' } }
                        }}
                      />

                      <FormControl fullWidth size="small" sx={{ mb: { xs: 1, sm: 2 } }}>
                        <InputLabel id={`points-label-${quest.id}`} sx={{ fontSize: '0.75rem' }}>Quest Points</InputLabel>
                        <Select
                          labelId={`points-label-${quest.id}`}
                          value={String(quest.points ?? 1)}
                          label="Quest Points"
                          onChange={(e) => handlePointsChange(quest.id, e)}
                          sx={{ fontSize: '0.75rem' }}
                        >
                          {[1, 2, 3, 4, 5].map((v) => (
                            <MenuItem key={v} value={String(v)}>{v}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Box>
                    <Box sx={{ width: "100%" }}>
                      <Typography 
                        variant="subtitle2" 
                        gutterBottom
                        sx={{ fontSize: '0.8125rem', mt: { xs: 0.5, sm: 1 } }}
                      >
                        Quest Notes
                      </Typography>
                      
                      <TextField
                        label="Notes"
                        value={quest.notes}
                        onChange={(e) => handleNotesChange(quest.id, e.target.value)}
                        fullWidth
                        multiline
                        rows={3}
                        variant="outlined"
                        size="small"
                        placeholder="Add notes about this quest here..."
                        slotProps={{
                          inputLabel: { sx: { fontSize: '0.75rem' } },
                          input: { sx: { fontSize: '0.8125rem' } }
                        }}
                      />
                    </Box>
                  </Box>
                </AccordionDetails>
              </Accordion>
            </ListItem>
          ))}
        </List>
      )}
      <ConfirmDialog
        open={questPendingDelete !== null}
        title="Delete quest?"
        message={`Delete quest "${questPendingDelete?.title ?? ''}"? This cannot be undone.`}
        confirmLabel="Delete"
        confirmColor="error"
        busy={partySaveInProgress}
        onConfirm={performQuestDelete}
        onCancel={() => setQuestPendingDelete(null)}
      />
    </Box>
  );
};

export default PartyQuests; 