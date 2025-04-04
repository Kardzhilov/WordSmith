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
  SelectChangeEvent
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Quest } from '../../types/Party';
import { useParty } from '../contexts/PartyContext';

const PartyQuests: React.FC = () => {
  const { party, addPartyQuest, updatePartyQuest, partySaveInProgress } = useParty();
  const [showAddForm, setShowAddForm] = useState(false);
  const [questTitle, setQuestTitle] = useState('');
  const [questDescription, setQuestDescription] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  
  // Reset form state
  const resetForm = () => {
    setQuestTitle('');
    setQuestDescription('');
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
      await addPartyQuest(questTitle.trim(), questDescription.trim());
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
  
  // Handle notes change for a quest
  const handleNotesChange = async (questId: string, notes: string) => {
    try {
      await updatePartyQuest(questId, { notes, updatedAt: new Date().toISOString() });
    } catch (err) {
      console.error('Error updating quest notes:', err);
    }
  };
  
  if (!party) {
    return null;
  }
  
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
      
      {showAddForm && (
        <Paper elevation={1} sx={{ p: 2, mb: 3 }}>
          <form onSubmit={handleAddQuest} className="quest-form">
            <Typography variant="subtitle1">Add New Quest</Typography>
            
            {localError && (
              <Typography color="error" variant="body2">
                {localError}
              </Typography>
            )}
            
            <TextField
              label="Quest Title"
              value={questTitle}
              onChange={(e) => setQuestTitle(e.target.value)}
              fullWidth
              required
              disabled={partySaveInProgress}
            />
            
            <TextField
              label="Quest Description"
              value={questDescription}
              onChange={(e) => setQuestDescription(e.target.value)}
              fullWidth
              multiline
              rows={3}
              disabled={partySaveInProgress}
            />
            
            <Button 
              type="submit" 
              variant="contained" 
              color="primary"
              disabled={partySaveInProgress || !questTitle.trim()}
            >
              Add Quest
            </Button>
          </form>
        </Paper>
      )}
      
      {!party.quests || party.quests.length === 0 ? (
        <Typography variant="body2" color="textSecondary">
          No quests have been added yet. Click "Add Quest" to create your first party quest.
        </Typography>
      ) : (
        <List>
          {party.quests.map((quest) => (
            <ListItem key={quest.id} disableGutters className="quest-list-item">
              <Accordion sx={{ width: '100%' }}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Box className="quest-header" sx={{ width: '100%', pr: 2 }}>
                    <Typography variant="subtitle1">{quest.title}</Typography>
                    <FormControl size="small" sx={{ minWidth: 120 }}>
                      <InputLabel id={`status-label-${quest.id}`}>Status</InputLabel>
                      <Select
                        labelId={`status-label-${quest.id}`}
                        value={quest.status}
                        label="Status"
                        onChange={(e) => handleStatusChange(quest.id, e)}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MenuItem value="active">Active</MenuItem>
                        <MenuItem value="completed">Completed</MenuItem>
                        <MenuItem value="failed">Failed</MenuItem>
                      </Select>
                    </FormControl>
                  </Box>
                </AccordionSummary>
                <AccordionDetails>
                  <Typography variant="body2" sx={{ mb: 2 }}>
                    {quest.description || 'No description provided.'}
                  </Typography>
                  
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