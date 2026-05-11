import React, { useState, useContext } from 'react';
import { Box, TextField, Button, Typography } from '@mui/material';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import { AuthContext } from '../contexts/AuthContextProvider';
import logger from '../../utils/logger';

interface JoinPartyFormProps {
  onJoinParty: (partyId: string) => Promise<void>;
}

const JoinPartyForm: React.FC<JoinPartyFormProps> = ({ onJoinParty }) => {
  const { user: nativeUser } = useContext(NativeAuthContext);
  const { isSignedIn } = useContext(AuthContext);
  const useInviteCode = !!(nativeUser && !isSignedIn);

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

    if (useInviteCode) {
      const codePattern = /^[a-zA-Z0-9!@#$%^&*\-_+=]{4,64}$/;
      if (!codePattern.test(trimmedId)) {
        setLocalError('Invalid invite code format.');
        return;
      }
    } else {
      // Google Drive IDs are typically around 33 characters and alphanumeric with some special chars
      const idPattern = /^[a-zA-Z0-9_-]{20,}$/;
      if (!idPattern.test(trimmedId)) {
        setLocalError('Invalid party ID format. Please check the ID and try again.');
        return;
      }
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
        {useInviteCode
          ? 'Enter the invite code provided by the party creator.'
          : 'Enter the party ID provided by the party creator. This ID is a unique identifier that allows you to connect to a specific party.'}
      </Typography>
      
      <TextField
        label={useInviteCode ? 'Invite Code' : 'Party ID'}
        value={partyId}
        onChange={(e) => setPartyId(e.target.value)}
        fullWidth
        required
        disabled={isSubmitting}
        placeholder={useInviteCode ? 'e.g., ABC123XYZ' : 'e.g., 1AbCdEfGhIjKlMnOpQrStUvWxYz123456'}
        helperText={useInviteCode ? 'The invite code shared by the party creator' : 'This is the folder ID shared by the party creator'}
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