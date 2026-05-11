import React, { useState } from 'react';
import { Box, TextField, Button, Typography } from '@mui/material';
import logger from '../../utils/logger';

interface CreatePartyFormProps {
  onCreateParty: (name: string, description: string) => Promise<void>;
}

const CreatePartyForm: React.FC<CreatePartyFormProps> = ({ onCreateParty }) => {
  const [partyName, setPartyName] = useState('');
  const [partyDescription, setPartyDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form
    if (!partyName.trim()) {
      setLocalError('Party name is required');
      return;
    }
    
    try {
      setIsSubmitting(true);
      setLocalError(null);
      
      await onCreateParty(partyName.trim(), partyDescription.trim());
    } catch (err) {
      logger.error('Error creating party:', err);
      setLocalError('Failed to create party. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} className="party-form">
      <Typography variant="h6">Create a New Party</Typography>
      
      {localError && (
        <Typography color="error" variant="body2">
          {localError}
        </Typography>
      )}
      
      <TextField
        label="Party Name"
        value={partyName}
        onChange={(e) => setPartyName(e.target.value)}
        fullWidth
        required
        disabled={isSubmitting}
      />
      
      <TextField
        label="Party Description (optional)"
        value={partyDescription}
        onChange={(e) => setPartyDescription(e.target.value)}
        fullWidth
        multiline
        rows={3}
        disabled={isSubmitting}
      />
      
      <Button
        type="submit"
        variant="contained"
        color="primary"
        disabled={isSubmitting || !partyName.trim()}
      >
        {isSubmitting ? 'Creating...' : 'Create Party'}
      </Button>
    </Box>
  );
};

export default CreatePartyForm; 