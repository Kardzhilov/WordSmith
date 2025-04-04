import React, { useState } from 'react';
import { 
  Box, 
  Typography, 
  Button, 
  TextField,
  List,
  ListItem,
  Paper,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  SelectChangeEvent,
  Grid,
  Chip,
  FormGroup,
  FormControlLabel,
  Checkbox
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Quest } from '../../types/Party';
import { useParty } from '../contexts/PartyContext';

const PartyQuests: React.FC = () => {
  const { party, addPartyQuest, updatePartyQuest, partySaveInProgress } = useParty();
  const [showAddForm, setShowAddForm] = useState(false);
  const [questTitle, setQuestTitle] = useState('');
  const [questDescription, setQuestDescription] = useState('');
  const [questRank, setQuestRank] = useState<'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S'>('F');
  const [questReward, setQuestReward] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [hideCompleted, setHideCompleted] = useState(false);
  const [hideFailed, setHideFailed] = useState(false);
  
  // Reset form state
  const resetForm = () => {
    setQuestTitle('');
    setQuestDescription('');
    setQuestRank('F');
    setQuestReward('');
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
      await addPartyQuest(questTitle.trim(), questDescription.trim(), questRank, questReward.trim());
      resetForm();
      setShowAddForm(false);
    } catch (err) {
      console.error('Error adding quest:', err);
      setLocalError('Failed to add quest. Please try again.');
    }
  };
  
  // Handle status change for a quest
  const handleStatusChange = async (questId: string, e: SelectChangeEvent<string>) => {
    const newStatus = e.target.value as 'active' | 'completed' | 'failed';
    try {
      await updatePartyQuest(questId, { status: newStatus });
    } catch (err) {
      console.error('Error updating quest status:', err);
    }
  };
  
  // Handle rank change for a quest
  const handleRankChange = async (questId: string, e: SelectChangeEvent<string>) => {
    const newRank = e.target.value as 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
    try {
      await updatePartyQuest(questId, { rank: newRank });
    } catch (err) {
      console.error('Error updating quest rank:', err);
    }
  };
  
  // Handle notes change for a quest
  const handleNotesChange = async (questId: string, notes: string) => {
    try {
      await updatePartyQuest(questId, { notes, updatedAt: new Date().toISOString() });
    } catch (err) {
      console.error('Error updating quest notes:', err);
    }
  };
  
  // Handle reward change for a quest
  const handleRewardChange = async (questId: string, reward: string) => {
    try {
      await updatePartyQuest(questId, { reward, updatedAt: new Date().toISOString() });
    } catch (err) {
      console.error('Error updating quest reward:', err);
    }
  };
  
  // Filter quests based on selected filters
  const getFilteredQuests = () => {
    if (!party?.quests) return [];
    
    return party.quests.filter(quest => {
      if (hideCompleted && quest.status === 'completed') return false;
      if (hideFailed && quest.status === 'failed') return false;
      return true;
    });
  };
  
  if (!party) {
    return null;
  }
  
  const filteredQuests = getFilteredQuests();
  
  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6">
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
        >
          {showAddForm ? 'Cancel' : 'Add Quest'}
        </Button>
      </Box>
      
      <Box sx={{ mb: 3 }}>
        <FormGroup row>
          <Typography variant="subtitle2" sx={{ mr: 2, alignSelf: 'center' }}>
            Filter:
          </Typography>
          <FormControlLabel
            control={
              <Checkbox 
                checked={hideCompleted}
                onChange={() => setHideCompleted(!hideCompleted)}
                color="primary"
              />
            }
            label="Hide Completed"
          />
          <FormControlLabel
            control={
              <Checkbox 
                checked={hideFailed}
                onChange={() => setHideFailed(!hideFailed)}
                color="primary"
              />
            }
            label="Hide Failed"
          />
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
            
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField
                  label="Quest Title"
                  value={questTitle}
                  onChange={(e) => setQuestTitle(e.target.value)}
                  fullWidth
                  required
                  disabled={partySaveInProgress}
                />
              </Grid>
              <Grid item xs={12} md={3}>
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
              </Grid>
              <Grid item xs={12} md={3}>
                <TextField
                  label="Reward"
                  value={questReward}
                  onChange={(e) => setQuestReward(e.target.value)}
                  fullWidth
                  disabled={partySaveInProgress}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  label="Quest Description"
                  value={questDescription}
                  onChange={(e) => setQuestDescription(e.target.value)}
                  fullWidth
                  multiline
                  rows={3}
                  disabled={partySaveInProgress}
                />
              </Grid>
            </Grid>
            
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
            <ListItem key={quest.id} disableGutters className="quest-list-item">
              <Accordion sx={{ width: '100%' }}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Box className="quest-header" sx={{ width: '100%', pr: 2, display: 'flex', alignItems: 'center' }}>
                    <Typography variant="subtitle1" sx={{ flexGrow: 1 }}>{quest.title}</Typography>
                    
                    <Chip 
                      label={`Rank ${quest.rank}`} 
                      size="small" 
                      color={quest.rank === 'S' ? 'secondary' : 'default'}
                      sx={{ mr: 1 }}
                    />
                    
                    <FormControl size="small" sx={{ minWidth: 120 }} onClick={(e) => e.stopPropagation()}>
                      <InputLabel id={`status-label-${quest.id}`}>Status</InputLabel>
                      <Select
                        labelId={`status-label-${quest.id}`}
                        value={quest.status}
                        label="Status"
                        onChange={(e) => handleStatusChange(quest.id, e)}
                      >
                        <MenuItem value="active">Active</MenuItem>
                        <MenuItem value="completed">Completed</MenuItem>
                        <MenuItem value="failed">Failed</MenuItem>
                      </Select>
                    </FormControl>
                  </Box>
                </AccordionSummary>
                <AccordionDetails>
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={6}>
                      <Typography variant="body2">
                        {quest.description || 'No description provided.'}
                      </Typography>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <Box sx={{ mb: 2 }}>
                        <FormControl fullWidth size="small">
                          <InputLabel id={`rank-label-${quest.id}`}>Rank</InputLabel>
                          <Select
                            labelId={`rank-label-${quest.id}`}
                            value={quest.rank}
                            label="Rank"
                            onChange={(e) => handleRankChange(quest.id, e)}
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
                        sx={{ mb: 2 }}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <Typography variant="subtitle2" gutterBottom>
                        Quest Notes
                      </Typography>
                      
                      <TextField
                        label="Notes"
                        value={quest.notes}
                        onChange={(e) => handleNotesChange(quest.id, e.target.value)}
                        fullWidth
                        multiline
                        rows={4}
                        variant="outlined"
                        size="small"
                        placeholder="Add notes about this quest here..."
                      />
                    </Grid>
                  </Grid>
                </AccordionDetails>
              </Accordion>
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
};

export default PartyQuests; 