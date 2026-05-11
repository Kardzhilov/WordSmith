import React, { useState, useEffect } from 'react';
import { Box, Typography, TextField, Button } from '@mui/material';
import { useParty } from '../contexts/PartyContext';
import logger from '../../utils/logger';

const PartyNotes: React.FC = () => {
  const { party, updatePartyNotes, partySaveInProgress } = useParty();
  const [notes, setNotes] = useState('');
  const [isDirty, setIsDirty] = useState(false);
  const [saveTimeout, setSaveTimeout] = useState<number | null>(null);
  
  // When party notes change, update local state
  useEffect(() => {
    if (party) {
      setNotes(party.notes || '');
      setIsDirty(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- party?.x optional chaining correctly narrows dependencies; ESLint cannot statically verify this pattern
  }, [party?.id, party?.notes]);
  
  // Handle notes change
  const handleNotesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const currentValue = e.target.value;
    setNotes(currentValue);
    setIsDirty(true);
    
    // Set up debounce for auto-save
    if (saveTimeout) {
      window.clearTimeout(saveTimeout);
    }
    
    const timeoutId = window.setTimeout(() => {
      saveNotes(currentValue);
    }, 2000); // Auto-save after 2 seconds of inactivity
    
    setSaveTimeout(timeoutId);
  };
  
  // Save notes
  const saveNotes = async (currentNotes = notes) => {
    if (!party || !isDirty || partySaveInProgress) {
      return;
    }
    
    try {
      await updatePartyNotes(currentNotes);
      setIsDirty(false);
    } catch (err) {
      logger.error('Error saving notes:', err);
    }
  };
  
  // Handle manual save
  const handleSave = () => {
    if (saveTimeout) {
      window.clearTimeout(saveTimeout);
      setSaveTimeout(null);
    }
    
    saveNotes();
  };
  
  if (!party) {
    return null;
  }
  
  return (
    <Box className="party-notes-container">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6">
          Party Notes
        </Typography>
        
        <Button 
          variant="outlined" 
          onClick={handleSave}
          disabled={partySaveInProgress || !isDirty}
        >
          {partySaveInProgress ? 'Saving...' : isDirty ? 'Save' : 'Saved'}
        </Button>
      </Box>
      
      <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
        Use this space to keep track of important information about your party's adventures. 
        Notes are saved automatically after you stop typing.
      </Typography>
      
      <TextField
        className="party-notes-editor"
        value={notes}
        onChange={handleNotesChange}
        multiline
        rows={20}
        fullWidth
        variant="outlined"
        placeholder="Enter party notes here..."
        disabled={partySaveInProgress}
      />
    </Box>
  );
};

export default PartyNotes; 