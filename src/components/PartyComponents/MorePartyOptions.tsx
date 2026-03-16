import React, { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Divider,
  List,
  ListItem,
  ListItemText,
  Paper,
  Tooltip,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  SelectChangeEvent
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { formatDistanceToNow } from 'date-fns';
import { Party } from '../../types/Party';
import { useParty } from '../contexts/PartyContext';
import { RANK_ORDER } from '../PartyCardComponents/rankConfig';
import logger from '../../utils/logger';

interface MorePartyOptionsProps {
  party: Party;
  isPartyCreator: boolean;
  onLeaveParty: () => Promise<void>;
  onDeleteParty: () => Promise<void>;
}

const MorePartyOptions: React.FC<MorePartyOptionsProps> = ({
  party,
  isPartyCreator,
  onLeaveParty,
  onDeleteParty,
}) => {
  const [openRenameDialog, setOpenRenameDialog] = useState(false);
  const [openRankUpDialog, setOpenRankUpDialog] = useState(false);
  const [newPartyName, setNewPartyName] = useState(party.name);
  const [newPartyDescription, setNewPartyDescription] = useState(party.description || '');
  const [copySuccess, setCopySuccess] = useState(false);
  const [idVisible, setIdVisible] = useState(false);

  const { updateParty, rankUpParty, updateRankProgress } = useParty();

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

  // Handle leave party button click
  const handleLeaveParty = async () => {
    if (window.confirm('Are you sure you want to leave this party? You can rejoin later with the party ID.')) {
      await onLeaveParty();
    }
  };

  // Handle delete party button click
  const handleDeleteParty = async () => {
    if (window.confirm('Are you sure you want to DELETE this party? This action cannot be undone!')) {
      if (window.confirm('This will permanently delete the party for ALL members. Are you absolutely sure?')) {
        await onDeleteParty();
      }
    }
  };

  // Handle opening the rename dialog
  const handleOpenRenameDialog = () => {
    setNewPartyName(party.name);
    setNewPartyDescription(party.description || '');
    setOpenRenameDialog(true);
  };

  // Handle closing the rename dialog
  const handleCloseRenameDialog = () => {
    setOpenRenameDialog(false);
  };

  // Handle submitting the rename dialog
  const handleSubmitRename = async () => {
    try {
      if (updateParty) {
        await updateParty({ name: newPartyName, description: newPartyDescription });
        setOpenRenameDialog(false);
      }
    } catch (error) {
      logger.error('Error updating party details:', error);
    }
  };

  // Handle party rank change
  const handlePartyRankChange = async (e: SelectChangeEvent<string>) => {
    try {
      const newRank = e.target.value as 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
      if (updateParty) {
        await updateParty({ rank: newRank });
      }
    } catch (error) {
      logger.error('Error updating party rank:', error);
    }
  };

  // Handle rank progress change
  const handleRankProgressChange = async (e: SelectChangeEvent<string>) => {
    try {
      await updateRankProgress(Number(e.target.value));
    } catch (error) {
      logger.error('Error updating rank progress:', error);
    }
  };

  // Handle rank-up confirmation
  const handleConfirmRankUp = async () => {
    try {
      await rankUpParty();
      setOpenRankUpDialog(false);
    } catch (error) {
      logger.error('Error ranking up party:', error);
    }
  };

  const nextRank = RANK_ORDER[RANK_ORDER.indexOf(party.rank) + 1] ?? null;
  const canRankUp = isPartyCreator && (party.rankProgress ?? 0) >= 10 && party.rank !== 'S';

  return (
    <Box className="more-party-options">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Share Party ID</Typography>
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

        <Typography variant="body2" color="textSecondary" sx={{ mt: 1, mb: 2 }}>
          Share this ID with others so they can join your party. They will need to use the "Join Party" option and enter this ID.
        </Typography>
      </Box>

      <Divider sx={{ my: 3 }} />

      <Box sx={{ mb: 4 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Members</Typography>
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
                {member.id === party.createdBy && (
                  <Typography variant="caption" color="primary">
                    Creator
                  </Typography>
                )}
              </ListItem>
            ))}
          </List>
        )}
      </Box>

      {isPartyCreator && (
        <Box sx={{ mb: 4 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>Settings</Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Button
              variant="outlined"
              color="primary"
              onClick={handleOpenRenameDialog}
              sx={{ alignSelf: 'center' }}
            >
              Update Party Details
            </Button>
            
            <Box sx={{ mt: 2, mb: 2 }}>
              <FormControl sx={{ minWidth: 200 }}>
                <InputLabel id="party-rank-label">Party Rank</InputLabel>
                <Select
                  labelId="party-rank-label"
                  value={party.rank || 'F'}
                  label="Party Rank"
                  onChange={handlePartyRankChange}
                >
                  <MenuItem value="F">F Rank</MenuItem>
                  <MenuItem value="E">E Rank</MenuItem>
                  <MenuItem value="D">D Rank</MenuItem>
                  <MenuItem value="C">C Rank</MenuItem>
                  <MenuItem value="B">B Rank</MenuItem>
                  <MenuItem value="A">A Rank</MenuItem>
                  <MenuItem value="S">S Rank</MenuItem>
                </Select>
              </FormControl>
            </Box>

            <Box sx={{ mt: 2, mb: 2 }}>
              <FormControl sx={{ minWidth: 200 }}>
                <InputLabel id="rank-progress-label">Progression Points</InputLabel>
                <Select
                  labelId="rank-progress-label"
                  value={String(party.rankProgress ?? 0)}
                  label="Progression Points"
                  onChange={handleRankProgressChange}
                  disabled={party.rank === 'S'}
                >
                  {Array.from({ length: 11 }, (_, i) => (
                    <MenuItem key={i} value={String(i)}>{i}/10</MenuItem>
                  ))}
                </Select>
              </FormControl>
              {canRankUp && (
                <Button
                  variant="contained"
                  color="success"
                  onClick={() => setOpenRankUpDialog(true)}
                  sx={{ ml: 2 }}
                  aria-label={`Rank up party to ${nextRank}`}
                >
                  Rank Up to {nextRank}
                </Button>
              )}
            </Box>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
              Created: {formatDistanceToNow(new Date(party.createdAt))} ago
            </Typography>
          </Box>
        </Box>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
        {isPartyCreator ? (
          <>
            <Button
              variant="outlined"
              color="error"
              onClick={handleDeleteParty}
              className="delete-party-button"
              sx={{ mx: 1 }}
            >
              Delete Party
            </Button>
            <Button
              variant="outlined"
              color="secondary"
              onClick={handleLeaveParty}
              className="leave-party-button"
              sx={{ mx: 1 }}
            >
              Leave Party
            </Button>
          </>
        ) : (
          <Button
            variant="outlined"
            color="secondary"
            onClick={handleLeaveParty}
            className="leave-party-button"
          >
            Leave Party
          </Button>
        )}
      </Box>

      <Divider sx={{ my: 3 }} />

      {/* Rename Party Dialog */}
      <Dialog open={openRenameDialog} onClose={handleCloseRenameDialog}>
        <DialogTitle>Update Party Details</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Party Name"
            type="text"
            fullWidth
            variant="outlined"
            value={newPartyName}
            onChange={(e) => setNewPartyName(e.target.value)}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            label="Party Description (Optional)"
            type="text"
            fullWidth
            variant="outlined"
            multiline
            rows={3}
            value={newPartyDescription}
            onChange={(e) => setNewPartyDescription(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseRenameDialog}>Cancel</Button>
          <Button onClick={handleSubmitRename} variant="contained" color="primary">
            Update
          </Button>
        </DialogActions>
      </Dialog>

      {/* Rank Up Confirmation Dialog */}
      <Dialog open={openRankUpDialog} onClose={() => setOpenRankUpDialog(false)}>
        <DialogTitle>Rank Up Party</DialogTitle>
        <DialogContent>
          <Typography>
            Promote <strong>{party.name}</strong> from <strong>{party.rank}</strong> to <strong>{nextRank}</strong>?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            This will reset rank progress and quests completed count to 0.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenRankUpDialog(false)}>Cancel</Button>
          <Button onClick={handleConfirmRankUp} variant="contained" color="success">
            Confirm Rank Up
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default MorePartyOptions; 