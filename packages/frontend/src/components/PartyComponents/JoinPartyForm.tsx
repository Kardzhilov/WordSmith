import React, { useState, useContext } from 'react';
import { Box, TextField, Button, Typography } from '@mui/material';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import logger from '../../utils/logger';

interface JoinPartyFormProps {
  onJoinParty: (partyId: string) => Promise<void>;
}

const JoinPartyForm: React.FC<JoinPartyFormProps> = ({ onJoinParty }) => {
  const { user: nativeUser } = useContext(NativeAuthContext);
  const useInviteCode = !!nativeUser;

  const [partyId, setPartyId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const trimmedId = partyId.trim();
    if (!trimmedId) {
      setLocalError(useInviteCode ? 'Invite code is required' : 'Party ID is required');
      return;
    }

    const codePattern = /^[a-zA-Z0-9!@#$%^&*\-_+=]{4,64}$/;
    if (!codePattern.test(trimmedId)) {
      setLocalError('Invalid invite code format.');
      return;
    }
    
    try {
      setIsSubmitting(true);
      setLocalError(null);
      
      await onJoinParty(trimmedId);
    } catch (err) {
      logger.error('Error joining party:', err);
      setLocalError('Failed to join party. Please check the ID and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} className="party-form">
      <Typography variant="h6">Join Existing Party</Typography>
      
      {localError && (
        <Typography color="error" variant="body2">
          {localError}
        </Typography>
      )}
      
      <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
        Enter the invite code provided by the party creator.
      </Typography>
      
      <TextField
        label={'Invite Code'}
        value={partyId}
        onChange={(e) => setPartyId(e.target.value)}
        fullWidth
        required
        disabled={isSubmitting}
        placeholder={'e.g., ABC123XYZ'}
        helperText={'The invite code shared by the party creator'}
      />
      
      <Button
        type="submit"
        variant="contained"
        color="primary"
        disabled={isSubmitting || !partyId.trim()}
      >
        {isSubmitting ? 'Joining...' : 'Join Party'}
      </Button>
    </Box>
  );
};

export default JoinPartyForm; 