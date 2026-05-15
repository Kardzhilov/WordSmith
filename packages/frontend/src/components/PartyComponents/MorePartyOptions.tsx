import React, { useState, useContext } from 'react';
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
  ListItemSecondaryAction,
  Paper,
  Tooltip,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  SelectChangeEvent,
  Chip,
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import FileUploadIcon from '@mui/icons-material/FileUpload';
import RefreshIcon from '@mui/icons-material/Refresh';
import PersonRemoveIcon from '@mui/icons-material/PersonRemove';
import { formatDistanceToNow } from 'date-fns';
import { Party } from '../../types/Party';
import { useParty } from '../contexts/PartyContext';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import { AuthContext } from '../contexts/AuthContextProvider';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import { RANK_ORDER } from '../PartyCardComponents/rankConfig';
import logger from '../../utils/logger';

interface MorePartyOptionsProps {
  party: Party;
  isPartyCreator: boolean;
  canManageParty: boolean;
  onLeaveParty: () => Promise<void>;
  onDeleteParty: () => Promise<void>;
}

const MorePartyOptions: React.FC<MorePartyOptionsProps> = ({
  party,
  isPartyCreator,
  canManageParty,
  onLeaveParty,
  onDeleteParty,
}) => {
  const [openRenameDialog, setOpenRenameDialog] = useState(false);
  const [openRankUpDialog, setOpenRankUpDialog] = useState(false);
  const [newPartyName, setNewPartyName] = useState(party.name);
  const [newPartyDescription, setNewPartyDescription] = useState(party.description || '');
  const [copySuccess, setCopySuccess] = useState(false);
  const [idVisible, setIdVisible] = useState(false);
  const [exportCopied, setExportCopied] = useState(false);
  const [kickConfirmId, setKickConfirmId] = useState<string | null>(null);
  const [regenConfirmOpen, setRegenConfirmOpen] = useState(false);
  const [transferConfirmId, setTransferConfirmId] = useState<string | null>(null);
  const [transferring, setTransferring] = useState(false);

  const { user: nativeUser } = useContext(NativeAuthContext);
  const { isSignedIn } = useContext(AuthContext);
  const { character } = useContext(ActiveCharacterContext);
  const useApi = !!(nativeUser && !isSignedIn);
  // For native users use the invite code, for Drive users use the party folder ID
  const shareValue = useApi ? (party.inviteCode ?? party.id) : party.id;
  const shareLabel = useApi ? 'Invite Code' : 'Party ID';

  const { updateParty, rankUpParty, updateRankProgress, updateMemberRole, kickMember, regenerateInviteCode, transferOwnership } = useParty();

  const handleMemberRoleChange = async (characterId: string, newRole: 'standard' | 'admin' | 'gm') => {
    try {
      await updateMemberRole(characterId, newRole);
    } catch (error) {
      logger.error('Error updating member role:', error);
    }
  };

  const roleLabel = (role?: string) => {
    switch (role) {
      case 'gm': return { label: 'GM', color: 'error' as const };
      case 'admin': return { label: 'Admin', color: 'warning' as const };
      default: return { label: 'Standard', color: 'default' as const };
    }
  };

  // Function to copy party share value to clipboard
  const copyPartyId = () => {
    try {
      // Fallback for browsers without clipboard API
      if (!navigator.clipboard) {
        const textArea = document.createElement('textarea');
        textArea.value = shareValue;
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
      navigator.clipboard.writeText(shareValue).then(() => {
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
  const canRankUp = canManageParty && (party.rankProgress ?? 0) >= 10 && party.rank !== 'S';

  // Handle kicking a member
  const handleKickMember = async (characterId: string) => {
    try {
      await kickMember(characterId);
      setKickConfirmId(null);
    } catch (error) {
      logger.error('Error kicking member:', error);
    }
  };

  // Handle transferring ownership
  const handleTransferOwnership = async (characterId: string) => {
    setTransferring(true);
    try {
      await transferOwnership(characterId);
      setTransferConfirmId(null);
    } catch (error) {
      logger.error('Error transferring ownership:', error);
    } finally {
      setTransferring(false);
    }
  };

  // Handle regenerating invite code
  const handleRegenerateInvite = async () => {
    try {
      await regenerateInviteCode();
      setRegenConfirmOpen(false);
    } catch (error) {
      logger.error('Error regenerating invite code:', error);
    }
  };

  return (
    <Box className="more-party-options">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Share {shareLabel}</Typography>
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
              {maskId(shareValue)}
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
              {copySuccess ? "Copied!" : `Copy ${shareLabel}`}
            </Button>
          </Tooltip>
        </Paper>

        <Typography variant="body2" color="textSecondary" sx={{ mt: 1, mb: 2 }}>
          Share this {shareLabel.toLowerCase()} with others so they can join your party.
        </Typography>

        {/* Regenerate invite code — admin+ only */}
        {canManageParty && useApi && (
          <Box sx={{ mt: 1 }}>
            <Tooltip title="Generates a new code — current members stay, old code stops working">
              <Button
                startIcon={<RefreshIcon />}
                variant="outlined"
                size="small"
                color="warning"
                onClick={() => setRegenConfirmOpen(true)}
              >
                Regenerate Invite Code
              </Button>
            </Tooltip>
          </Box>
        )}

        {/* Export code for Google users — lets native users import this party */}
        {!useApi && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="body2" sx={{ mb: 1 }}>
              Export party data for players who use password login:
            </Typography>
            <Tooltip title={exportCopied ? 'Copied!' : 'Copy export code to clipboard'}>
              <Button
                startIcon={<FileUploadIcon />}
                variant="outlined"
                size="small"
                onClick={async () => {
                  try {
                    const payload = {
                      name: party.name,
                      description: party.description,
                      notes: party.notes,
                      credits: party.credits,
                      quests: party.quests?.map(q => ({
                        title: q.title,
                        description: q.description,
                        rank: q.rank,
                        reward: q.reward,
                        points: q.points,
                      })),
                      loot: party.loot?.map(l => ({
                        name: l.name,
                        description: l.description,
                        quantity: l.quantity,
                      })),
                    };
                    const code = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));

                    // Prefer the async Clipboard API in secure contexts.
                    let copied = false;
                    if (navigator.clipboard && window.isSecureContext) {
                      try {
                        await navigator.clipboard.writeText(code);
                        copied = true;
                      } catch (err) {
                        logger.warn('Clipboard API write failed, falling back to textarea', err);
                      }
                    }

                    // Fallback: hidden textarea + execCommand('copy').
                    if (!copied) {
                      const ta = document.createElement('textarea');
                      ta.value = code;
                      ta.setAttribute('readonly', '');
                      ta.style.position = 'fixed';
                      ta.style.top = '-1000px';
                      ta.style.opacity = '0';
                      document.body.appendChild(ta);
                      ta.select();
                      try {
                        copied = document.execCommand('copy');
                      } finally {
                        document.body.removeChild(ta);
                      }
                    }

                    if (!copied) {
                      // Last resort: show the code in a prompt so the user can copy manually.
                      window.prompt('Copy the export code below:', code);
                    }

                    setExportCopied(true);
                    setTimeout(() => setExportCopied(false), 2500);
                  } catch (err) {
                    logger.error('Failed to build/copy party export code', err);
                    window.alert('Failed to copy export code. See console for details.');
                  }
                }}
              >
                {exportCopied ? 'Copied!' : 'Copy Export Code'}
              </Button>
            </Tooltip>
          </Box>
        )}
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
                  secondary={`${member.species ?? ''}${member.level ? ` · Lv${member.level}` : ''} · Joined ${formatDistanceToNow(new Date(member.joinedAt))} ago`}
                />
                <ListItemSecondaryAction sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  {isPartyCreator ? (
                    <FormControl size="small" sx={{ minWidth: 110 }}>
                      <Select
                        value={member.role ?? 'standard'}
                        onChange={(e) => handleMemberRoleChange(member.id, e.target.value as 'standard' | 'admin' | 'gm')}
                        aria-label={`Change role for ${member.name}`}
                      >
                        <MenuItem value="standard">Standard</MenuItem>
                        <MenuItem value="admin">Admin</MenuItem>
                        <MenuItem value="gm">GM</MenuItem>
                      </Select>
                    </FormControl>
                  ) : (
                    <Chip
                      label={roleLabel(member.role ?? (member.id === party.createdBy ? 'admin' : 'standard')).label}
                      color={roleLabel(member.role ?? (member.id === party.createdBy ? 'admin' : 'standard')).color}
                      size="small"
                      sx={{ ml: 1 }}
                    />
                  )}
                  {/* Kick button — admin+ can kick non-creator members */}
                  {canManageParty && useApi && member.id !== party.createdBy && (
                    <Tooltip title={`Kick ${member.name}`}>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => setKickConfirmId(member.id)}
                        aria-label={`Kick ${member.name}`}
                      >
                        <PersonRemoveIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </ListItemSecondaryAction>
              </ListItem>
            ))}
          </List>
        )}

        {/* GM Observers section */}
        {party.gmObservers && party.gmObservers.length > 0 && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>GM Observers</Typography>
            <List dense>
              {party.gmObservers.map(obs => (
                <ListItem key={obs.id}>
                  <ListItemText primary={obs.displayName} secondary={`Observing since ${formatDistanceToNow(new Date(obs.joinedAt))} ago`} />
                  <Chip label="GM" color="error" size="small" sx={{ ml: 1 }} />
                </ListItem>
              ))}
            </List>
          </Box>
        )}

        {/* Transfer Ownership — creator only, requires at least one other member */}
        {isPartyCreator && useApi && party.members.filter(m => m.id !== character?.id).length > 0 && (
          <Box sx={{ mt: 3 }}>
            <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>Transfer Ownership</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Select a member to become the new party owner. You will become a regular Admin.
            </Typography>
            <List dense>
              {party.members.filter(m => m.id !== character?.id).map(member => (
                <ListItem key={member.id}>
                  <ListItemText primary={member.name} secondary={member.species ? `${member.species}${member.level ? ` · Lv${member.level}` : ''}` : undefined} />
                  <ListItemSecondaryAction>
                    <Button
                      size="small"
                      variant="outlined"
                      color="warning"
                      onClick={() => setTransferConfirmId(member.id)}
                    >
                      Transfer
                    </Button>
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
            </List>
          </Box>
        )}
      </Box>

      {canManageParty && (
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

      {/* Kick member confirmation dialog */}
      <Dialog open={kickConfirmId !== null} onClose={() => setKickConfirmId(null)}>
        <DialogTitle>Kick Member</DialogTitle>
        <DialogContent>
          <Typography>
            Kick <strong>{party.members.find(m => m.id === kickConfirmId)?.name ?? 'this member'}</strong> from the party?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            The invite code will be regenerated automatically so they cannot rejoin immediately.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setKickConfirmId(null)}>Cancel</Button>
          <Button onClick={() => kickConfirmId && handleKickMember(kickConfirmId)} variant="contained" color="error">
            Kick
          </Button>
        </DialogActions>
      </Dialog>

      {/* Regen invite code confirmation dialog */}
      <Dialog open={regenConfirmOpen} onClose={() => setRegenConfirmOpen(false)}>
        <DialogTitle>Regenerate Invite Code</DialogTitle>
        <DialogContent>
          <Typography>
            Generate a new invite code for <strong>{party.name}</strong>?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Current members keep their membership. Anyone with the old code will no longer be able to join.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRegenConfirmOpen(false)}>Cancel</Button>
          <Button onClick={handleRegenerateInvite} variant="contained" color="warning">
            Regenerate
          </Button>
        </DialogActions>
      </Dialog>

      {/* Transfer ownership confirmation dialog */}
      <Dialog open={transferConfirmId !== null} onClose={() => setTransferConfirmId(null)}>
        <DialogTitle>Transfer Party Ownership</DialogTitle>
        <DialogContent>
          <Typography>
            Transfer ownership of <strong>{party.name}</strong> to{' '}
            <strong>{party.members.find(m => m.id === transferConfirmId)?.name ?? 'this member'}</strong>?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            They will become the new party owner. You will remain as an Admin member.
            This action cannot be undone without their cooperation.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTransferConfirmId(null)} disabled={transferring}>Cancel</Button>
          <Button
            onClick={() => transferConfirmId && handleTransferOwnership(transferConfirmId)}
            variant="contained"
            color="warning"
            disabled={transferring}
          >
            {transferring ? 'Transferring…' : 'Transfer Ownership'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default MorePartyOptions; 