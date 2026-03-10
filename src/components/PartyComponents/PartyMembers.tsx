import React from 'react';
import { 
  Box, 
  Typography, 
  List, 
  ListItem, 
  ListItemText, 
  Paper, 
  Divider,
  Button,
  Tooltip,
  IconButton
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { Party } from '../../types/Party';
import { formatDistanceToNow } from 'date-fns';
import logger from '../../utils/logger';

interface PartyMembersProps {
  party: Party;
}

const PartyMembers: React.FC<PartyMembersProps> = ({ party }) => {
  const [copySuccess, setCopySuccess] = React.useState(false);
  const [idVisible, setIdVisible] = React.useState(false);

  // Function to copy party ID to clipboard
  const copyPartyId = () => {
    try {
      // Fallback for browsers without clipboard API
      if (!navigator.clipboard) {
        const textArea = document.createElement('textarea');
        textArea.value = party.id;
        textArea.style.position = 'fixed'; // Avoid scrolling to bottom
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        try {
          const successful = document.execCommand('copy');
          setCopySuccess(successful);
          setTimeout(() => setCopySuccess(false), 2000);
        } catch (err) {
          logger.error('Fallback: Could not copy text: ', err);
        }
        
        document.body.removeChild(textArea);
        return;
      }

      // Modern clipboard API
      navigator.clipboard.writeText(party.id).then(() => {
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
      });
    } catch (err) {
      logger.error('Failed to copy text: ', err);
    }
  };

  // Function to mask the party ID 
  const maskId = (id: string) => {
    if (!id) return '••••••••••';
    return idVisible ? id : '•'.repeat(id.length);
  };

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Share Party ID
      </Typography>

      <Paper elevation={1} className="party-id-display" sx={{ p: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', flexGrow: 1, overflow: 'hidden' }}>
          <Typography 
            variant="body2" 
            className="party-id-text" 
            sx={{ 
              fontFamily: 'monospace', 
              letterSpacing: '1px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              flexGrow: 1
            }}
            onClick={() => setIdVisible(true)}
          >
            {maskId(party.id)}
          </Typography>
          <IconButton 
            size="small" 
            onClick={() => setIdVisible(!idVisible)}
            sx={{ ml: 1 }}
          >
            {idVisible ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
          </IconButton>
        </Box>
        <Tooltip title={copySuccess ? "Copied!" : "Copy to clipboard"}>
          <Button 
            startIcon={<ContentCopyIcon />} 
            onClick={copyPartyId}
            size="small"
            sx={{ ml: 1 }}
          >
            {copySuccess ? "Copied!" : "Copy ID"}
          </Button>
        </Tooltip>
      </Paper>

      <Typography variant="body2" color="textSecondary" sx={{ mt: 1, mb: 3 }}>
        Share this ID with others so they can join your party. They will need to use the "Join Party" option and enter this ID.
      </Typography>

      <Divider sx={{ my: 2 }} />

      <Typography variant="h6" gutterBottom>
        Members ({party.members?.length || 0})
      </Typography>

      {!party.members || party.members.length === 0 ? (
        <Typography variant="body2" color="textSecondary">
          No members in this party yet.
        </Typography>
      ) : (
        <List className="party-members-list">
          {party.members.map((member) => (
            <ListItem key={member.id} className="party-member-item">
              <ListItemText
                primary={member.name}
                secondary={`Joined ${formatDistanceToNow(new Date(member.joinedAt))} ago`}
              />
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
};

export default PartyMembers; 