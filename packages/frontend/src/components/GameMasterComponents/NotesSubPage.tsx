import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Box,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Button,
  Card,
  CardContent,
  CardActions,
  Collapse,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
  Chip,
} from '@mui/material';
import {
  Add as AddIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Save as SaveIcon,
  Edit as EditIcon,
  Done as DoneIcon,
  Cancel as CancelIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import { Campaign } from '../../types/Campaign';
import {
  loadCampaignsFromDrive,
  saveSingleCampaign,
  createCampaign,
  endSession,
  updateSessionNotes,
  toggleSessionCollapse,
  updateCurrentSessionNotes,
  getLastAccessedCampaign,
  deleteCampaign,
} from '../../logic/utils/campaignUtils';
import { useCachedData } from '../../hooks/useCachedData';

const NotesSubPage: React.FC = () => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [currentCampaignId, setCurrentCampaignId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showNewCampaignDialog, setShowNewCampaignDialog] = useState(false);
  const [newCampaignName, setNewCampaignName] = useState('');
  const [editingSessionId, setEditingSessionId] = useState<number | null>(null);
  const [editingSessionNotes, setEditingSessionNotes] = useState('');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [campaignToDelete, setCampaignToDelete] = useState<Campaign | null>(null);
  
  // Local state for current session notes to avoid UI lag
  const [currentSessionNotes, setCurrentSessionNotes] = useState('');
  
  // Ref to track debounce timeout
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Use cached data for campaigns
  const {
    data: cachedCampaigns,
    loading,
    error: cacheError
  } = useCachedData(loadCampaignsFromDrive, { 
    cacheKey: 'campaigns',
    cacheDuration: 5 * 60 * 1000 // 5 minutes
  });

  // Update local state when cached data changes
  useEffect(() => {
    if (cachedCampaigns) {
      setCampaigns(cachedCampaigns as Campaign[]);
    }
  }, [cachedCampaigns]);

  // Update error state if cache error occurs
  useEffect(() => {
    if (cacheError) {
      setError(cacheError);
    }
  }, [cacheError]);

  const currentCampaign = campaigns.find(c => c.id === currentCampaignId);

  // Set current campaign to last accessed one when campaigns load
  useEffect(() => {
    if (campaigns.length > 0 && !currentCampaignId) {
      const lastAccessed = getLastAccessedCampaign(campaigns);
      if (lastAccessed) {
        setCurrentCampaignId(lastAccessed.id);
      } else {
        setCurrentCampaignId(campaigns[0].id);
      }
    }
  }, [campaigns, currentCampaignId]);

  // Sync local currentSessionNotes with campaign data when campaign changes
  useEffect(() => {
    if (currentCampaign) {
      setCurrentSessionNotes(currentCampaign.currentSessionNotes);
    } else {
      setCurrentSessionNotes('');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Intentionally depends on campaign ID only; adding full currentCampaign would re-sync on every notes save
  }, [currentCampaign?.id]);

  // Debounced save function
  const debouncedSave = useCallback(async (notes: string) => {
    if (!currentCampaign) return;

    try {
      setSaving(true);
      const updatedCampaign = updateCurrentSessionNotes(currentCampaign, notes);
      
      await saveSingleCampaign(updatedCampaign);
      
      // Update the campaigns state
      setCampaigns(prevCampaigns => 
        prevCampaigns.map(campaign => 
          campaign.id === currentCampaign.id ? updatedCampaign : campaign
        )
      );
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save session notes');
    } finally {
      setSaving(false);
    }
  }, [currentCampaign]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  const handleCreateCampaign = async () => {
    if (!newCampaignName.trim()) return;

    try {
      setSaving(true);
      const newCampaign = createCampaign(newCampaignName.trim());
      
      await saveSingleCampaign(newCampaign);
      
      const updatedCampaigns = [...campaigns, newCampaign];
      setCampaigns(updatedCampaigns);
      setCurrentCampaignId(newCampaign.id);
      setNewCampaignName('');
      setShowNewCampaignDialog(false);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create campaign');
    } finally {
      setSaving(false);
    }
  };

  const handleCampaignChange = async (campaignId: string) => {
    setCurrentCampaignId(campaignId);
    
    try {
      // Update last accessed time
      const campaignToUpdate = campaigns.find(c => c.id === campaignId);
      if (campaignToUpdate) {
        const updatedCampaign = { ...campaignToUpdate, lastAccessed: new Date().toISOString() };
        
        await saveSingleCampaign(updatedCampaign);
        
        const updatedCampaigns = campaigns.map(campaign => 
          campaign.id === campaignId ? updatedCampaign : campaign
        );
        setCampaigns(updatedCampaigns);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update campaign access time');
    }
  };

  const handleCurrentNotesChange = (notes: string) => {
    // Update local state immediately for responsive UI
    setCurrentSessionNotes(notes);
    
    // Clear existing timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    
    // Set new timeout to save after 1 second of inactivity
    saveTimeoutRef.current = setTimeout(() => {
      debouncedSave(notes);
    }, 1000);
  };

  const handleEndSession = async () => {
    if (!currentCampaign) return;

    // Clear any pending save timeout since we're ending the session
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }

    try {
      setSaving(true);
      // First update the current session notes with the latest local state
      const updatedCampaignWithNotes = updateCurrentSessionNotes(currentCampaign, currentSessionNotes);
      // Then end the session
      const updatedCampaign = endSession(updatedCampaignWithNotes);
      
      await saveSingleCampaign(updatedCampaign);
      
      const updatedCampaigns = campaigns.map(campaign => 
        campaign.id === currentCampaign.id ? updatedCampaign : campaign
      );
      setCampaigns(updatedCampaigns);
      setCurrentSessionNotes(''); // Clear local state
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to end session');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSessionCollapse = async (sessionId: number) => {
    if (!currentCampaign) return;

    const updatedCampaign = toggleSessionCollapse(currentCampaign, sessionId);
    const updatedCampaigns = campaigns.map(campaign => 
      campaign.id === currentCampaign.id ? updatedCampaign : campaign
    );
    
    setCampaigns(updatedCampaigns);
  };

  const handleEditSession = (sessionId: number, notes: string) => {
    setEditingSessionId(sessionId);
    setEditingSessionNotes(notes);
  };

  const handleSaveSessionEdit = async () => {
    if (!currentCampaign || editingSessionId === null) return;

    try {
      setSaving(true);
      const updatedCampaign = updateSessionNotes(currentCampaign, editingSessionId, editingSessionNotes);
      
      await saveSingleCampaign(updatedCampaign);
      
      const updatedCampaigns = campaigns.map(campaign => 
        campaign.id === currentCampaign.id ? updatedCampaign : campaign
      );
      setCampaigns(updatedCampaigns);
      setEditingSessionId(null);
      setEditingSessionNotes('');
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save session edit');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelSessionEdit = () => {
    setEditingSessionId(null);
    setEditingSessionNotes('');
  };

  const handleDeleteCampaign = (campaign: Campaign) => {
    setCampaignToDelete(campaign);
    setShowDeleteDialog(true);
  };

  const handleConfirmDelete = async () => {
    if (!campaignToDelete) return;

    try {
      setSaving(true);
      await deleteCampaign(campaignToDelete.name);
      
      // Remove the campaign from local state
      const updatedCampaigns = campaigns.filter(c => c.id !== campaignToDelete.id);
      setCampaigns(updatedCampaigns);
      
      // If we deleted the current campaign, switch to another one or clear selection
      if (currentCampaignId === campaignToDelete.id) {
        if (updatedCampaigns.length > 0) {
          setCurrentCampaignId(updatedCampaigns[0].id);
        } else {
          setCurrentCampaignId(null);
        }
      }
      
      setShowDeleteDialog(false);
      setCampaignToDelete(null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete campaign');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelDelete = () => {
    setShowDeleteDialog(false);
    setCampaignToDelete(null);
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 200 }}>
        <CircularProgress />
        <Typography sx={{ ml: 2 }}>Loading campaigns...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, height: '100%', overflow: 'auto' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" component="h2">
          Campaign Notes
        </Typography>
        <Button
          variant="outlined"
          startIcon={<AddIcon />}
          onClick={() => setShowNewCampaignDialog(true)}
        >
          New Campaign
        </Button>
      </Box>

      {/* Error Alert */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Campaign Selector */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-end' }}>
          <FormControl fullWidth>
            <InputLabel>Campaign</InputLabel>
            <Select
              value={currentCampaignId || ''}
              label="Campaign"
              onChange={(e) => handleCampaignChange(e.target.value)}
              disabled={campaigns.length === 0}
            >
              {campaigns.map((campaign) => (
                <MenuItem key={campaign.id} value={campaign.id}>
                  {campaign.name}
                  {campaign.sessions.length > 0 && (
                    <Chip 
                      label={`${campaign.sessions.length} sessions`} 
                      size="small" 
                      sx={{ ml: 1 }} 
                    />
                  )}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          {currentCampaign && (
            <Button
              variant="outlined"
              color="error"
              startIcon={<DeleteIcon />}
              onClick={() => handleDeleteCampaign(currentCampaign)}
              sx={{ minWidth: 'auto', height: '56px' }}
            >
              Delete
            </Button>
          )}
        </Box>
      </Box>

      {currentCampaign ? (
        <>
          {/* Current Session Notes */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">
                  Session Notes (Session {currentCampaign.nextSessionId})
                </Typography>
                <Button
                  variant="contained"
                  onClick={handleEndSession}
                  disabled={!currentSessionNotes.trim() || saving}
                  startIcon={saving ? <CircularProgress size={16} /> : <SaveIcon />}
                >
                  End Session
                </Button>
              </Box>
              <TextField
                fullWidth
                multiline
                rows={8}
                value={currentSessionNotes}
                onChange={(e) => handleCurrentNotesChange(e.target.value)}
                placeholder="Enter your session notes here..."
                variant="outlined"
              />
            </CardContent>
          </Card>

          {/* Previous Sessions */}
          {currentCampaign.sessions.length > 0 && (
            <Typography variant="h6" sx={{ mb: 2 }}>
              Previous Sessions
            </Typography>
          )}

          {currentCampaign.sessions
            .slice()
            .reverse()
            .map((session) => (
              <Card key={session.id} sx={{ mb: 2 }}>
                <CardActions sx={{ justifyContent: 'space-between', py: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <IconButton
                      onClick={() => handleToggleSessionCollapse(session.id)}
                      size="small"
                    >
                      {session.isCollapsed ? <ExpandMoreIcon /> : <ExpandLessIcon />}
                    </IconButton>
                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                      Session {session.id}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ ml: 2 }}>
                      {formatTimestamp(session.timestamp)}
                    </Typography>
                  </Box>
                  <IconButton
                    size="small"
                    onClick={() => handleEditSession(session.id, session.notes)}
                  >
                    <EditIcon />
                  </IconButton>
                </CardActions>
                
                <Collapse in={!session.isCollapsed}>
                  <CardContent sx={{ pt: 0 }}>
                    {editingSessionId === session.id ? (
                      <Box>
                        <TextField
                          fullWidth
                          multiline
                          rows={6}
                          value={editingSessionNotes}
                          onChange={(e) => setEditingSessionNotes(e.target.value)}
                          variant="outlined"
                        />
                        <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                          <Button
                            variant="contained"
                            size="small"
                            startIcon={<DoneIcon />}
                            onClick={handleSaveSessionEdit}
                            disabled={saving}
                          >
                            Save
                          </Button>
                          <Button
                            variant="outlined"
                            size="small"
                            startIcon={<CancelIcon />}
                            onClick={handleCancelSessionEdit}
                          >
                            Cancel
                          </Button>
                        </Box>
                      </Box>
                    ) : (
                      <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                        {session.notes}
                      </Typography>
                    )}
                  </CardContent>
                </Collapse>
              </Card>
            ))}

          {currentCampaign.sessions.length === 0 && (
            <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
              No sessions yet. Start taking notes above and click "End Session" to save your first session.
            </Typography>
          )}
        </>
      ) : campaigns.length === 0 ? (
        <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
          No campaigns yet. Create your first campaign to start taking session notes.
        </Typography>
      ) : null}

      {/* New Campaign Dialog */}
      <Dialog open={showNewCampaignDialog} onClose={() => setShowNewCampaignDialog(false)}>
        <DialogTitle>Create New Campaign</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Campaign Name"
            fullWidth
            variant="outlined"
            value={newCampaignName}
            onChange={(e) => setNewCampaignName(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter' && newCampaignName.trim()) {
                handleCreateCampaign();
              }
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowNewCampaignDialog(false)}>Cancel</Button>
          <Button 
            onClick={handleCreateCampaign}
            disabled={!newCampaignName.trim()}
            variant="contained"
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Campaign Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onClose={handleCancelDelete}>
        <DialogTitle>Delete Campaign</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete the campaign "{campaignToDelete?.name}"?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            This action will permanently delete the campaign and all of its session notes. This cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancelDelete}>Cancel</Button>
          <Button 
            onClick={handleConfirmDelete}
            disabled={saving}
            variant="contained"
            color="error"
            startIcon={saving ? <CircularProgress size={16} /> : <DeleteIcon />}
          >
            Delete Campaign
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default NotesSubPage;
