import React, { useState, useEffect, useCallback, useRef, useContext } from 'react';
import { v4 as uuidv4 } from 'uuid';
import {
  Box,
  Typography,
  Tabs,
  Tab,
  Card,
  CardContent,
  CardActions,
  Button,
  Chip,
  Divider,
  List,
  ListItem,
  ListItemText,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  InputAdornment,
  Collapse,
  Tooltip,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Person as PersonIcon,
  Group as GroupIcon,
  Casino as GenerateIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  Search as SearchIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { TbRefresh } from 'react-icons/tb';
import { NPC, Party, PeopleData, LOCATION_DATA } from '../../types/People';
import {
  loadPeopleFromDrive,
  savePeopleToDrive,
  createNPC,
  createParty,
  saveNPC,
  deleteNPC,
  saveParty,
  deleteParty,
  generateRandomNPC,
} from '../../logic/utils/peopleUtils';
import { useCachedData } from '../../hooks/useCachedData';
import { 
  validateShareLink, 
  fetchSharedStats, 
  extractFileIdFromLink 
} from '../../logic/utils/linkedCharactersUtils';
import { AuthContext } from '../contexts/AuthContextProvider';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import { apiRequest } from '../../services/apiClient';
import logger from '../../utils/logger';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`people-tabpanel-${index}`}
      aria-labelledby={`people-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

const PeopleSubPage: React.FC = () => {
  const { isSignedIn } = useContext(AuthContext);
  const { user: nativeUser } = useContext(NativeAuthContext);
  const useApi = !!(nativeUser && !isSignedIn);
  const [tabValue, setTabValue] = useState(0);
  const [peopleData, setPeopleData] = useState<PeopleData>({ npcs: [], parties: [] });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // GM live parties (native users only) — all parties the user is involved in
  interface GmCharacter {
    id: string; name: string; species?: string; level?: number;
    xp?: number; currentHealth?: number; maxHealth?: number;
    currentStamina?: number; maxStamina?: number;
    defense?: number; regenerationRate?: number; speed?: number;
    words?: string[];
    sharedStats?: { stats: unknown; shareToken: string; lastUpdated: string } | null;
  }
  interface GmPartyMember { characterId: string; role: string; joinedAt: string; character: GmCharacter }
  interface GmObserver { id: string; userId: string; joinedAt: string; user: { id: string; displayName: string; email: string } }
  interface GmParty { id: string; name: string; rank: string; createdById: string; members: GmPartyMember[]; gmObservers?: GmObserver[] }

  const [gmParties, setGmParties] = useState<GmParty[]>([]);
  const [gmPartiesLoading, setGmPartiesLoading] = useState(false);
  const [expandedPartyId, setExpandedPartyId] = useState<string | null>(null);
  const [refreshingMember, setRefreshingMember] = useState<string | null>(null);
  // memberStats: partyId -> characterId -> live stats from API
  const [memberStats, setMemberStats] = useState<Record<string, Record<string, GmCharacter>>>({});
  // Full character profile dialog (GM read-only view)
  interface GmCharacterProfile {
    id: string; name: string; species?: string; level?: number; xp?: number;
    growth?: number; age?: number;
    currentHealth?: number; maxHealth?: number; currentStamina?: number; maxStamina?: number;
    defense?: number; regenerationRate?: number; speed?: number; shield?: boolean;
    words?: string[]; wordsNum?: number; credits?: number; channelingStone?: string | null;
    learnedSkills?: unknown; inventory?: unknown; specialCombatAbilities?: unknown;
    notes?: unknown; wordPresets?: unknown; modifiers?: unknown;
  }
  const [profileDialogCharId, setProfileDialogCharId] = useState<string | null>(null);
  const [profileData, setProfileData] = useState<GmCharacterProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const handleViewFullProfile = async (characterId: string) => {
    setProfileDialogCharId(characterId);
    setProfileData(null);
    setProfileError(null);
    setProfileLoading(true);
    try {
      const data = await apiRequest<GmCharacterProfile>(`/gm/people/character-profile/${characterId}`);
      setProfileData(data ?? null);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Failed to load profile');
    } finally {
      setProfileLoading(false);
    }
  };
  // Join-as-GM dialog
  const [joinGmDialogOpen, setJoinGmDialogOpen] = useState(false);
  const [joinGmCode, setJoinGmCode] = useState('');
  const [joinGmLoading, setJoinGmLoading] = useState(false);
  const [joinGmError, setJoinGmError] = useState<string | null>(null);

  const loadGmParties = useCallback(() => {
    if (!useApi) return;
    let cancelled = false;
    setGmPartiesLoading(true);
    apiRequest<GmParty[]>('/gm/people/party-members')
      .then(data => { if (!cancelled) setGmParties(data ?? []); })
      .catch(err => logger.error('Failed to load GM parties:', err))
      .finally(() => { if (!cancelled) setGmPartiesLoading(false); });
    return () => { cancelled = true; };
  }, [useApi]);

  useEffect(() => {
    loadGmParties();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useApi]);

  const handleRefreshMember = async (partyId: string, characterId: string) => {
    setRefreshingMember(characterId);
    try {
      const data = await apiRequest<GmCharacter>(`/gm/people/character-stats/${characterId}`);
      if (data) {
        setMemberStats(prev => ({
          ...prev,
          [partyId]: { ...(prev[partyId] ?? {}), [characterId]: data },
        }));
      }
    } catch (err) {
      logger.error('Failed to refresh member stats:', err);
    } finally {
      setRefreshingMember(null);
    }
  };

  const handleJoinAsGm = async () => {
    if (!joinGmCode.trim()) return;
    setJoinGmLoading(true);
    setJoinGmError(null);
    try {
      await apiRequest('/parties/join-as-gm', { method: 'POST', body: { inviteCode: joinGmCode.trim() } });
      setJoinGmDialogOpen(false);
      setJoinGmCode('');
      loadGmParties();
    } catch (err: unknown) {
      setJoinGmError(err instanceof Error ? err.message : 'Failed to join party');
    } finally {
      setJoinGmLoading(false);
    }
  };

  const handleLeaveGmParty = async (partyId: string) => {
    try {
      await apiRequest(`/parties/${partyId}/leave-as-gm`, { method: 'POST', body: {} });
      setGmParties(prev => prev.filter(p => p.id !== partyId));
    } catch (err) {
      logger.error('Failed to leave GM party:', err);
    }
  };
  
  // NPC Dialog states
  const [showNPCDialog, setShowNPCDialog] = useState(false);
  const [editingNPC, setEditingNPC] = useState<NPC | null>(null);
  const [npcForm, setNPCForm] = useState<Partial<NPC>>({});
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [selectedGender, setSelectedGender] = useState<'male' | 'female' | 'nonbinary' | 'random'>('random');
  
  // Party Dialog states
  const [showPartyDialog, setShowPartyDialog] = useState(false);
  const [editingParty, setEditingParty] = useState<Party | null>(null);
  const [partyForm, setPartyForm] = useState<Partial<Party>>({});
  const [partyMembers, setPartyMembers] = useState<Party['members']>([]);
  const [editingMember, setEditingMember] = useState<Party['members'][0] | null>(null);
  const [showMemberDialog, setShowMemberDialog] = useState(false);
  
  // View Member Details Dialog state
  const [viewingMember, setViewingMember] = useState<Party['members'][0] | null>(null);
  const [showViewMemberDialog, setShowViewMemberDialog] = useState(false);
  const [showShareLink, setShowShareLink] = useState(false);
  
  // Debounced save
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Search and sort states
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [sortBy, setSortBy] = useState<'alphabetical' | 'country' | 'lastCreated'>('lastCreated');

  // Auth-aware loader — uses API for native users, Drive for Google users
  const peopleLoader = useCallback((): Promise<PeopleData> => {
    if (useApi) {
      return apiRequest<PeopleData>('/gm/people').then(d => d ?? { npcs: [], parties: [] });
    }
    return loadPeopleFromDrive();
  }, [useApi]);

  // Use cached data for people
  const {
    data: cachedPeopleData,
    loading,
    error: cacheError
  } = useCachedData(peopleLoader, { 
    cacheKey: useApi ? 'people-data-api' : 'people-data',
    cacheDuration: 5 * 60 * 1000 // 5 minutes
  });

  // Update local state when cached data changes
  useEffect(() => {
    if (cachedPeopleData) {
      setPeopleData(cachedPeopleData as PeopleData);
    }
  }, [cachedPeopleData]);

  // Update error state if cache error occurs
  useEffect(() => {
    if (cacheError) {
      setError(cacheError);
    }
  }, [cacheError]);

  // Cleanup function for save timeout
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  // Debounced save function
  const debouncedSave = useCallback(async (data: PeopleData) => {
    try {
      setSaving(true);
      if (useApi) {
        await apiRequest('/gm/people', { method: 'PUT', body: data });
      } else {
        await savePeopleToDrive(data);
      }
      setHasUnsavedChanges(false);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save people data');
    } finally {
      setSaving(false);
    }
  }, [useApi]);

  // Save with debouncing
  const handleSave = useCallback((data: PeopleData) => {
    setPeopleData(data);
    setHasUnsavedChanges(true);
    
    // Clear existing timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    
    // Set new timeout to save after 1 second
    saveTimeoutRef.current = setTimeout(() => {
      debouncedSave(data);
    }, 1000);
  }, [debouncedSave]);

  // Tab handling
  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  // NPC Dialog handlers
  const handleOpenNPCDialog = (npc?: NPC) => {
    if (npc) {
      setEditingNPC(npc);
      setNPCForm(npc);
    } else {
      setEditingNPC(null);
      setNPCForm({});
    }
    // Reset generation state
    setSelectedLocation('');
    setSelectedGender('random');
    setShowNPCDialog(true);
  };

  const handleCloseNPCDialog = () => {
    setShowNPCDialog(false);
    setEditingNPC(null);
    setNPCForm({});
  };

  const handleGenerateNPC = async () => {
    try {
      const generatedNPC = await generateRandomNPC(selectedLocation || undefined, selectedGender);
      setNPCForm(generatedNPC);
    } catch (_err) {
      setError('Failed to generate NPC');
    }
  };

  const handleSaveNPC = () => {
    if (!npcForm.name || !npcForm.species || !npcForm.description) {
      setError('Name, species, and description are required for NPCs');
      return;
    }

    let npcToSave: NPC;
    if (editingNPC) {
      npcToSave = { ...editingNPC, ...npcForm } as NPC;
    } else {
      npcToSave = createNPC(npcForm.name, npcForm.species, npcForm.description);
      Object.assign(npcToSave, npcForm);
    }

    const updatedData = saveNPC(peopleData, npcToSave);
    handleSave(updatedData);
    handleCloseNPCDialog();
  };

  const handleDeleteNPC = (npcId: string) => {
    const updatedData = deleteNPC(peopleData, npcId);
    handleSave(updatedData);
  };

  // Party Dialog handlers
  const handleOpenPartyDialog = (party?: Party) => {
    if (party) {
      setEditingParty(party);
      setPartyForm(party);
      setPartyMembers(party.members || []);
    } else {
      setEditingParty(null);
      setPartyForm({ members: [] });
      setPartyMembers([]);
    }
    setShowPartyDialog(true);
  };

  const handleClosePartyDialog = () => {
    setShowPartyDialog(false);
    setEditingParty(null);
    setPartyForm({});
    setPartyMembers([]);
    setShowMemberDialog(false);
    setEditingMember(null);
  };

  const handleSaveParty = () => {
    if (!partyForm.name) {
      setError('Party name is required');
      return;
    }

    let partyToSave: Party;
    if (editingParty) {
      partyToSave = { ...editingParty, ...partyForm, members: partyMembers } as Party;
    } else {
      partyToSave = createParty(partyForm.name, partyForm.description);
      Object.assign(partyToSave, partyForm, { members: partyMembers });
    }

    const updatedData = saveParty(peopleData, partyToSave);
    handleSave(updatedData);
    handleClosePartyDialog();
  };

  const handleDeleteParty = (partyId: string) => {
    const updatedData = deleteParty(peopleData, partyId);
    handleSave(updatedData);
  };

  // Member management handlers
  const handleOpenMemberDialog = (member?: Party['members'][0]) => {
    if (member) {
      setEditingMember(member);
    } else {
      setEditingMember({
        id: uuidv4(),
        characterName: '',
        playerName: '',
        species: 'Human',
        level: 1,
        role: '',
        notes: ''
      });
    }
    setShowMemberDialog(true);
  };

  const handleCloseMemberDialog = () => {
    setShowMemberDialog(false);
    setEditingMember(null);
  };

  const handleSaveMember = async () => {
    if (!editingMember || !editingMember.characterName) {
      setError('Character name is required');
      return;
    }

    let memberToSave = { ...editingMember };

    // If share link is provided, validate and fetch stats
    if (memberToSave.shareLink && memberToSave.shareLink.trim()) {
      try {
        const validation = await validateShareLink(memberToSave.shareLink);
        if (!validation.valid) {
          setError(validation.error || 'Invalid share link');
          return;
        }

        // Fetch initial stats
        const fileId = validation.fileId!;
        const stats = await fetchSharedStats(fileId);
        
        // Preserve player name, overwrite everything else from shared stats
        const preservedPlayerName = memberToSave.playerName;
        memberToSave = {
          ...memberToSave,
          characterName: stats.characterName,
          species: stats.species,
          level: stats.level,
          playerName: preservedPlayerName,
          shareFileId: fileId,
          linkedStats: stats,
          lastFetched: new Date().toISOString()
        };
      } catch (error: unknown) {
        const err = error as Error;
        setError(err.message || 'Failed to fetch linked stats');
        return;
      }
    } else {
      // Clear linked data if share link is removed
      memberToSave.shareFileId = undefined;
      memberToSave.linkedStats = undefined;
      memberToSave.lastFetched = undefined;
    }

    const updatedMembers = [...partyMembers];
    const existingIndex = updatedMembers.findIndex((m) => m.id === memberToSave.id);
    
    if (existingIndex >= 0) {
      updatedMembers[existingIndex] = memberToSave;
    } else {
      updatedMembers.push(memberToSave);
    }

    setPartyMembers(updatedMembers);
    handleCloseMemberDialog();
  };

  const handleDeleteMember = (memberId: string) => {
    const updatedMembers = partyMembers.filter(m => m.id !== memberId);
    setPartyMembers(updatedMembers);
  };

  // Handle viewing member details
  const handleViewMember = (member: Party['members'][0]) => {
    setViewingMember(member);
    setShowViewMemberDialog(true);
  };

  // Handle refresh stats in view dialog
  const handleRefreshViewMemberStats = async () => {
    if (!viewingMember?.shareLink || !viewingMember?.shareFileId) return;

    try {
      const fileId = extractFileIdFromLink(viewingMember.shareLink);
      if (!fileId) {
        alert('Invalid share link');
        return;
      }

      const stats = await fetchSharedStats(fileId);
      if (stats) {
        // Update the viewing member
        const updatedMember = {
          ...viewingMember,
          linkedStats: stats,
          lastFetched: new Date().toISOString()
        };
        setViewingMember(updatedMember);

        // Also update in peopleData
        setPeopleData(prev => ({
          ...prev,
          parties: prev.parties.map(party => ({
            ...party,
            members: party.members.map(m =>
              m.id === viewingMember.id ? updatedMember : m
            )
          }))
        }));
      }
    } catch (error) {
      logger.error('Failed to refresh member stats:', error);
      alert('Failed to refresh stats');
    }
  };

  // Filter and sort NPCs
  const filteredAndSortedNPCs = React.useMemo(() => {
    let filtered = peopleData.npcs;

    // Apply search filter
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(npc => 
        npc.name.toLowerCase().includes(searchLower) ||
        npc.species.toLowerCase().includes(searchLower) ||
        (npc.location && npc.location.toLowerCase().includes(searchLower)) ||
        (npc.occupation && npc.occupation.toLowerCase().includes(searchLower)) ||
        npc.description.toLowerCase().includes(searchLower)
      );
    }

    // Apply sorting
    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'alphabetical':
          return a.name.localeCompare(b.name);
        case 'country': {
          const locationA = a.location || '';
          const locationB = b.location || '';
          if (locationA === locationB) {
            return a.name.localeCompare(b.name);
          }
          return locationA.localeCompare(locationB);
        }
        case 'lastCreated':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });

    return sorted;
  }, [peopleData.npcs, searchTerm, sortBy]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 200 }}>
        <CircularProgress />
        <Typography sx={{ ml: 2 }}>Loading people data...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, height: '100%', overflow: 'auto' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" component="h2">
          People Management
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {hasUnsavedChanges && (
            <Chip 
              label="Unsaved changes" 
              color="warning" 
              size="small"
              icon={saving ? <CircularProgress size={16} /> : undefined}
            />
          )}
          {saving && <CircularProgress size={20} />}
        </Box>
      </Box>

      {/* Error Alert */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs value={tabValue} onChange={handleTabChange}>
          <Tab 
            label={`NPCs (${peopleData.npcs.length})`} 
            icon={<PersonIcon />} 
            iconPosition="start"
          />
          <Tab 
            label={`Parties (${peopleData.parties.length + gmParties.length})`} 
            icon={<GroupIcon />} 
            iconPosition="start"
          />
        </Tabs>
      </Box>

      {/* NPCs Tab */}
      <TabPanel value={tabValue} index={0}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h6">
            Non-Player Characters ({filteredAndSortedNPCs.length})
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenNPCDialog()}
          >
            Add NPC
          </Button>
        </Box>

        {/* Search and Sort Controls */}
        <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
          <TextField
            placeholder="Search NPCs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }
            }}
            sx={{ flexGrow: 1, minWidth: 200 }}
            size="small"
          />
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Sort by</InputLabel>
            <Select
              value={sortBy}
              label="Sort by"
              onChange={(e) => setSortBy(e.target.value as 'alphabetical' | 'country' | 'lastCreated')}
            >
              <MenuItem value="lastCreated">Last Created</MenuItem>
              <MenuItem value="alphabetical">Alphabetical</MenuItem>
              <MenuItem value="country">By Country</MenuItem>
            </Select>
          </FormControl>
        </Box>

        {filteredAndSortedNPCs.length === 0 ? (
          <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
            {peopleData.npcs.length === 0 
              ? "No NPCs yet. Create your first NPC to get started!" 
              : "No NPCs match your search criteria."}
          </Typography>
        ) : (
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
            {filteredAndSortedNPCs.map((npc) => (
              <Box sx={{ flex: "1 1 auto", minWidth: { xs: "100%", md: "50%", lg: "33.33%" } }} key={npc.id}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      {npc.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      {npc.species} {npc.occupation && `• ${npc.occupation}`} {npc.location && `• ${npc.location}`}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 2 }}>
                      {npc.description}
                    </Typography>
                    {npc.tags && npc.tags.length > 0 && (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
                        {npc.tags.map((tag, index) => (
                          <Chip key={index} label={tag} size="small" variant="outlined" />
                        ))}
                      </Box>
                    )}
                  </CardContent>
                  <CardActions>
                    <IconButton 
                      size="small" 
                      onClick={() => handleOpenNPCDialog(npc)}
                      color="primary"
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton 
                      size="small" 
                      onClick={() => handleDeleteNPC(npc.id)}
                      color="error"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </CardActions>
                </Card>
              </Box>
            ))}
          </Box>
        )}
      </TabPanel>

      {/* Parties Tab */}
      <TabPanel value={tabValue} index={1}>
        {/* Live parties from API (native users) */}
        {useApi && (
          <Box sx={{ mb: 4 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="h6">Live Parties</Typography>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Tooltip title="Refresh party list">
                  <IconButton size="small" onClick={loadGmParties} disabled={gmPartiesLoading}>
                    <TbRefresh />
                  </IconButton>
                </Tooltip>
                <Button variant="outlined" size="small" startIcon={<AddIcon />} onClick={() => setJoinGmDialogOpen(true)}>
                  Join as GM
                </Button>
              </Box>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Parties you created, joined, or are observing as GM.
            </Typography>
            {gmPartiesLoading ? (
              <CircularProgress size={24} />
            ) : gmParties.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No live parties yet. Create a party in the Party tab, or join one as GM using the invite code.
              </Typography>
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {gmParties.map(gp => (
                  <Card variant="outlined" key={gp.id}>
                    <CardContent sx={{ pb: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="h6">{gp.name}</Typography>
                          <Chip label={`Rank ${gp.rank ?? 'F'}`} size="small" />
                          <Chip label={`${gp.members.length} member${gp.members.length !== 1 ? 's' : ''}`} size="small" variant="outlined" />
                        </Box>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Button size="small" onClick={() => setExpandedPartyId(expandedPartyId === gp.id ? null : gp.id)}>
                            {expandedPartyId === gp.id ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
                            {expandedPartyId === gp.id ? 'Hide' : 'View Members'}
                          </Button>
                          {/* Leave-as-GM — only available to actual GM observers, not member-based access */}
                          {gp.gmObservers?.some(o => o.userId === nativeUser?.id) && (
                            <Button size="small" color="error" variant="outlined" onClick={() => handleLeaveGmParty(gp.id)}>
                              Leave GM
                            </Button>
                          )}
                        </Box>
                      </Box>
                    </CardContent>

                    <Collapse in={expandedPartyId === gp.id}>
                      <CardContent sx={{ pt: 0 }}>
                        <Typography variant="subtitle2" sx={{ mb: 1 }}>Members</Typography>
                        {gp.members.map(m => {
                          const live = memberStats[gp.id]?.[m.characterId];
                          const char = live ?? m.character;
                          return (
                            <Box
                              key={m.characterId}
                              sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 1.5, mb: 1 }}
                            >
                              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <Box>
                                  <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                                    {char.name}
                                    {char.species && <Typography component="span" variant="body2" color="text.secondary"> · {char.species}</Typography>}
                                    {char.level != null && <Typography component="span" variant="body2" color="text.secondary"> · Lv {char.level}</Typography>}
                                  </Typography>
                                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 0.5 }}>
                                    {char.currentHealth != null && char.maxHealth != null && (
                                      <Chip size="small" label={`HP ${char.currentHealth}/${char.maxHealth}`} color={char.currentHealth <= (char.maxHealth ?? 1) * 0.3 ? 'error' : 'default'} variant="outlined" />
                                    )}
                                    {char.currentStamina != null && char.maxStamina != null && (
                                      <Chip size="small" label={`SP ${char.currentStamina}/${char.maxStamina}`} variant="outlined" />
                                    )}
                                    {char.defense != null && char.defense > 0 && (
                                      <Chip size="small" label={`DEF ${char.defense}`} variant="outlined" />
                                    )}
                                    {char.speed != null && char.speed > 0 && (
                                      <Chip size="small" label={`SPD ${char.speed}`} variant="outlined" />
                                    )}
                                    {char.regenerationRate != null && char.regenerationRate > 0 && (
                                      <Chip size="small" label={`REGEN ${char.regenerationRate}`} variant="outlined" />
                                    )}
                                    {char.xp != null && (
                                      <Chip size="small" label={`XP ${char.xp}`} variant="outlined" />
                                    )}
                                  </Box>
                                  {char.words && char.words.length > 0 && (
                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                                      {char.words.map((w, i) => (
                                        <Chip key={i} size="small" label={String(w)} color="primary" variant="outlined" />
                                      ))}
                                    </Box>
                                  )}
                                </Box>
                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                                  <Tooltip title="Refresh stats from server">
                                    <IconButton
                                      size="small"
                                      onClick={() => handleRefreshMember(gp.id, m.characterId)}
                                      disabled={refreshingMember === m.characterId}
                                    >
                                      {refreshingMember === m.characterId ? <CircularProgress size={16} /> : <RefreshIcon fontSize="small" />}
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="View full character profile">
                                    <Button size="small" variant="outlined" onClick={() => handleViewFullProfile(m.characterId)} sx={{ fontSize: '0.65rem', py: 0.25 }}>
                                      Profile
                                    </Button>
                                  </Tooltip>
                                </Box>
                              </Box>
                            </Box>
                          );
                        })}

                        {/* GM Observers */}
                        {gp.gmObservers && gp.gmObservers.length > 0 && (
                          <Box sx={{ mt: 1 }}>
                            <Typography variant="subtitle2" color="text.secondary">GM Observers</Typography>
                            {gp.gmObservers.map(o => (
                              <Chip key={o.id} size="small" label={`${o.user.displayName} (GM)`} color="warning" variant="outlined" sx={{ mr: 0.5, mt: 0.5 }} />
                            ))}
                          </Box>
                        )}
                      </CardContent>
                    </Collapse>
                  </Card>
                ))}
              </Box>
            )}
            <Divider sx={{ my: 3 }} />
          </Box>
        )}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h6">
            Adventure Parties
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenPartyDialog()}
          >
            Add Party
          </Button>
        </Box>

        {peopleData.parties.length === 0 ? (
          <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
            No parties yet. Create your first party to get started!
          </Typography>
        ) : (
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
            {peopleData.parties.map((party) => (
              <Box sx={{ width: "100%" }} key={party.id}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                      <Box>
                        <Typography variant="h6" gutterBottom>
                          {party.name}
                        </Typography>
                        {party.description && (
                          <Typography variant="body2" color="text.secondary" gutterBottom>
                            {party.description}
                          </Typography>
                        )}
                      </Box>
                      <Box>
                        <IconButton 
                          size="small" 
                          onClick={() => handleOpenPartyDialog(party)}
                          color="primary"
                        >
                          <EditIcon />
                        </IconButton>
                        <IconButton 
                          size="small" 
                          onClick={() => handleDeleteParty(party.id)}
                          color="error"
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Box>
                    </Box>
                    
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>
                      Members ({party.members.length}):
                    </Typography>
                    {party.members.length === 0 ? (
                      <Typography variant="body2" color="text.secondary">
                        No members added yet
                      </Typography>
                    ) : (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                        {party.members.map((member, index) => (
                          <Chip 
                            key={index} 
                            label={`${member.characterName} (${member.species}, Lvl ${member.level})`}
                            variant="outlined"
                            size="small"
                            onClick={() => handleViewMember(member)}
                            sx={{ cursor: 'pointer' }}
                          />
                        ))}
                      </Box>
                    )}
                  </CardContent>
                </Card>
              </Box>
            ))}
          </Box>
        )}
      </TabPanel>

      {/* Join-as-GM Dialog */}
      <Dialog open={joinGmDialogOpen} onClose={() => { setJoinGmDialogOpen(false); setJoinGmCode(''); setJoinGmError(null); }} maxWidth="xs" fullWidth>
        <DialogTitle>Join Party as GM</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Enter the party invite code to join as a GM observer. You won't need a character — your username will appear in the GM observers list.
          </Typography>
          {joinGmError && <Alert severity="error" sx={{ mb: 2 }}>{joinGmError}</Alert>}
          <TextField
            autoFocus
            label="Invite Code"
            fullWidth
            value={joinGmCode}
            onChange={e => setJoinGmCode(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleJoinAsGm()}
            disabled={joinGmLoading}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setJoinGmDialogOpen(false); setJoinGmCode(''); setJoinGmError(null); }}>Cancel</Button>
          <Button onClick={handleJoinAsGm} variant="contained" disabled={joinGmLoading || !joinGmCode.trim()}>
            {joinGmLoading ? <CircularProgress size={20} /> : 'Join as GM'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* NPC Dialog */}
      <Dialog 
        open={showNPCDialog} 
        onClose={handleCloseNPCDialog}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {editingNPC ? 'Edit NPC' : 'Create New NPC'}
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <FormControl size="small" sx={{ minWidth: 100 }}>
                <InputLabel>Location</InputLabel>
                <Select
                  value={selectedLocation}
                  label="Location"
                  onChange={(e) => setSelectedLocation(e.target.value)}
                >
                  <MenuItem value="">Random</MenuItem>
                  {Object.keys(LOCATION_DATA).map((location) => (
                    <MenuItem key={location} value={location}>{location}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" sx={{ minWidth: 100 }}>
                <InputLabel>Gender</InputLabel>
                <Select
                  value={selectedGender}
                  label="Gender"
                  onChange={(e) => setSelectedGender(e.target.value as 'male' | 'female' | 'nonbinary' | 'random')}
                >
                  <MenuItem value="random">Random</MenuItem>
                  <MenuItem value="male">Male</MenuItem>
                  <MenuItem value="female">Female</MenuItem>
                  <MenuItem value="nonbinary">Non-Binary</MenuItem>
                </Select>
              </FormControl>
              <Button
                startIcon={<GenerateIcon />}
                onClick={handleGenerateNPC}
                variant="outlined"
                size="small"
              >
                Generate
              </Button>
            </Box>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, mt: 1 }}>
            <Box sx={{ flex: "1 1 50%", minWidth: { xs: "100%", sm: "50%" } }}>
              <TextField
                fullWidth
                label="Name *"
                value={npcForm.name || ''}
                onChange={(e) => setNPCForm({ ...npcForm, name: e.target.value })}
              />
            </Box>
            <Box sx={{ flex: "1 1 50%", minWidth: { xs: "100%", sm: "50%" } }}>
              <FormControl fullWidth>
                <InputLabel>Species *</InputLabel>
                <Select
                  value={npcForm.species || ''}
                  label="Species *"
                  onChange={(e) => setNPCForm({ ...npcForm, species: e.target.value })}
                >
                  <MenuItem value="Human">Human</MenuItem>
                  <MenuItem value="Elf">Elf</MenuItem>
                  <MenuItem value="Dwarf">Dwarf</MenuItem>
                  <MenuItem value="Ivorian">Ivorian</MenuItem>
                  <MenuItem value="Changeling">Changeling</MenuItem>
                  <MenuItem value="Beastkin">Beastkin</MenuItem>
                  <MenuItem value="Arcan">Arcan</MenuItem>
                  <MenuItem value="Mole">Mole</MenuItem>
                </Select>
              </FormControl>
            </Box>
            <Box sx={{ flex: "1 1 50%", minWidth: { xs: "100%", sm: "50%" } }}>
              <FormControl fullWidth>
                <InputLabel>Location</InputLabel>
                <Select
                  value={npcForm.location || ''}
                  label="Location"
                  onChange={(e) => setNPCForm({ ...npcForm, location: e.target.value })}
                >
                  <MenuItem value="Blix">Blix</MenuItem>
                  <MenuItem value="Mayania">Mayania</MenuItem>
                  <MenuItem value="Montclair">Montclair</MenuItem>
                  <MenuItem value="Rosethorn">Rosethorn</MenuItem>
                  <MenuItem value="Stonewall">Stonewall</MenuItem>
                </Select>
              </FormControl>
            </Box>
            <Box sx={{ flex: "1 1 50%", minWidth: { xs: "100%", sm: "50%" } }}>
              <TextField
                fullWidth
                label="Occupation"
                value={npcForm.occupation || ''}
                onChange={(e) => setNPCForm({ ...npcForm, occupation: e.target.value })}
              />
            </Box>
            <Box sx={{ width: "100%" }}>
              <TextField
                fullWidth
                label="Description *"
                multiline
                rows={3}
                value={npcForm.description || ''}
                onChange={(e) => setNPCForm({ ...npcForm, description: e.target.value })}
              />
            </Box>
            <Box sx={{ width: "100%" }}>
              <TextField
                fullWidth
                label="Personality"
                multiline
                rows={2}
                value={npcForm.personality || ''}
                onChange={(e) => setNPCForm({ ...npcForm, personality: e.target.value })}
              />
            </Box>
            <Box sx={{ width: "100%" }}>
              <TextField
                fullWidth
                label="Appearance"
                multiline
                rows={2}
                value={npcForm.appearance || ''}
                onChange={(e) => setNPCForm({ ...npcForm, appearance: e.target.value })}
              />
            </Box>
            <Box sx={{ width: "100%" }}>
              <TextField
                fullWidth
                label="Notes"
                multiline
                rows={3}
                value={npcForm.notes || ''}
                onChange={(e) => setNPCForm({ ...npcForm, notes: e.target.value })}
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseNPCDialog} startIcon={<CancelIcon />}>
            Cancel
          </Button>
          <Button 
            onClick={handleSaveNPC} 
            variant="contained"
            startIcon={<SaveIcon />}
          >
            {editingNPC ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Party Dialog */}
      <Dialog 
        open={showPartyDialog} 
        onClose={handleClosePartyDialog}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {editingParty ? 'Edit Party' : 'Create New Party'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, mt: 1 }}>
            <Box sx={{ width: "100%" }}>
              <TextField
                fullWidth
                label="Party Name *"
                value={partyForm.name || ''}
                onChange={(e) => setPartyForm({ ...partyForm, name: e.target.value })}
              />
            </Box>
            <Box sx={{ width: "100%" }}>
              <TextField
                fullWidth
                label="Description"
                multiline
                rows={3}
                value={partyForm.description || ''}
                onChange={(e) => setPartyForm({ ...partyForm, description: e.target.value })}
              />
            </Box>
            
            {/* Party Members Section */}
            <Box sx={{ width: "100%" }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 2, mb: 1 }}>
                <Typography variant="h6">Party Members</Typography>
                <Button
                  startIcon={<AddIcon />}
                  onClick={() => handleOpenMemberDialog()}
                  variant="outlined"
                  size="small"
                >
                  Add Member
                </Button>
              </Box>
              
              {partyMembers.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ p: 2, textAlign: 'center' }}>
                  No members added yet. Click "Add Member" to get started.
                </Typography>
              ) : (
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
                  {partyMembers.map((member) => (
                    <Box sx={{ flex: "1 1 50%", minWidth: { xs: "100%", sm: "50%" } }} key={member.id}>
                      <Card variant="outlined" sx={{ p: 2 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                          <Box>
                            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                              {member.characterName}
                            </Typography>
                            {member.playerName && (
                              <Typography variant="body2" color="text.secondary">
                                Player: {member.playerName}
                              </Typography>
                            )}
                            <Typography variant="body2">
                              {member.species} • Level {member.level}
                              {member.role && ` • ${member.role}`}
                            </Typography>
                            {member.shareLink && (
                              <Chip 
                                label="Live Stats Linked" 
                                size="small" 
                                color="success" 
                                icon={<GroupIcon />}
                                sx={{ mt: 0.5 }}
                              />
                            )}
                            {member.linkedStats && (
                              <Box sx={{ mt: 1, p: 1, bgcolor: 'background.paper', borderRadius: 1 }}>
                                <Typography variant="caption" sx={{ display: 'block' }}>
                                  HP: {member.linkedStats.stats.health.current}/{member.linkedStats.stats.health.max} • 
                                  ST: {member.linkedStats.stats.stamina.current}/{member.linkedStats.stats.stamina.max}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  DEF: {member.linkedStats.stats.defence} • RGN: {member.linkedStats.stats.regen} • SPD: {member.linkedStats.stats.speed}
                                </Typography>
                              </Box>
                            )}
                            {member.notes && (
                              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                {member.notes}
                              </Typography>
                            )}
                          </Box>
                          <Box>
                            {member.shareLink && (
                              <IconButton
                                size="small"
                                onClick={async () => {
                                  try {
                                    const fileId = extractFileIdFromLink(member.shareLink!);
                                    if (fileId) {
                                      const stats = await fetchSharedStats(fileId);
                                      const updatedMembers = partyMembers.map(m => 
                                        m.id === member.id 
                                          ? { ...m, linkedStats: stats, shareFileId: fileId, lastFetched: new Date().toISOString() }
                                          : m
                                      );
                                      setPartyMembers(updatedMembers);
                                    }
                                  } catch (error) {
                                    logger.error('Failed to fetch stats:', error);
                                  }
                                }}
                                color="primary"
                                title="Refresh stats"
                              >
                                <TbRefresh />
                              </IconButton>
                            )}
                            <IconButton
                              size="small"
                              onClick={() => handleOpenMemberDialog(member)}
                            >
                              <EditIcon />
                            </IconButton>
                            <IconButton
                              size="small"
                              onClick={() => handleDeleteMember(member.id)}
                              color="error"
                            >
                              <DeleteIcon />
                            </IconButton>
                          </Box>
                        </Box>
                      </Card>
                    </Box>
                  ))}
                </Box>
              )}
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClosePartyDialog} startIcon={<CancelIcon />}>
            Cancel
          </Button>
          <Button 
            onClick={handleSaveParty} 
            variant="contained"
            startIcon={<SaveIcon />}
          >
            {editingParty ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Member Dialog */}
      <Dialog 
        open={showMemberDialog} 
        onClose={handleCloseMemberDialog}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {editingMember && partyMembers.some(m => m.id === editingMember.id) ? 'Edit Member' : 'Add New Member'}
        </DialogTitle>
        <DialogContent>
          {editingMember && (
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, mt: 1 }}>
              <Box sx={{ width: "100%" }}>
                <TextField
                  fullWidth
                  label="Character Name *"
                  value={editingMember.characterName || ''}
                  onChange={(e) => setEditingMember({ ...editingMember, characterName: e.target.value })}
                />
              </Box>
              <Box sx={{ width: "100%" }}>
                <TextField
                  fullWidth
                  label="Player Name"
                  value={editingMember.playerName || ''}
                  onChange={(e) => setEditingMember({ ...editingMember, playerName: e.target.value })}
                />
              </Box>
              <Box sx={{ flex: "1 1 50%", minWidth: { xs: "100%", sm: "50%" } }}>
                <FormControl fullWidth>
                  <InputLabel>Species</InputLabel>
                  <Select
                    value={editingMember.species || 'Human'}
                    label="Species"
                    onChange={(e) => setEditingMember({ ...editingMember, species: e.target.value })}
                  >
                    <MenuItem value="Human">Human</MenuItem>
                    <MenuItem value="Elf">Elf</MenuItem>
                    <MenuItem value="Dwarf">Dwarf</MenuItem>
                    <MenuItem value="Ivorian">Ivorian</MenuItem>
                    <MenuItem value="Changeling">Changeling</MenuItem>
                    <MenuItem value="Beastkin">Beastkin</MenuItem>
                    <MenuItem value="Arcan">Arcan</MenuItem>
                    <MenuItem value="Mole">Mole</MenuItem>
                  </Select>
                </FormControl>
              </Box>
              <Box sx={{ flex: "1 1 50%", minWidth: { xs: "100%", sm: "50%" } }}>
                <TextField
                  fullWidth
                  label="Level"
                  type="number"
                  slotProps={{ htmlInput: { min: 1, max: 20 } }}
                  value={editingMember.level || 1}
                  onChange={(e) => setEditingMember({ ...editingMember, level: parseInt(e.target.value) || 1 })}
                />
              </Box>
              <Box sx={{ width: "100%" }}>
                <TextField
                  fullWidth
                  label="Role (Tank, DPS, Support, etc.)"
                  value={editingMember.role || ''}
                  onChange={(e) => setEditingMember({ ...editingMember, role: e.target.value })}
                />
              </Box>
              <Box sx={{ width: "100%" }}>
                <TextField
                  fullWidth
                  label="Notes"
                  multiline
                  rows={3}
                  value={editingMember.notes || ''}
                  onChange={(e) => setEditingMember({ ...editingMember, notes: e.target.value })}
                />
              </Box>
              <Box sx={{ width: "100%" }}>
                <TextField
                  fullWidth
                  label="Player Character Share Link (Optional)"
                  placeholder="https://drive.google.com/file/d/{fileId}/view"
                  value={editingMember.shareLink || ''}
                  onChange={(e) => setEditingMember({ ...editingMember, shareLink: e.target.value })}
                  helperText="Link player's shared stats for real-time stat updates"
                />
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseMemberDialog} startIcon={<CancelIcon />}>
            Cancel
          </Button>
          <Button 
            onClick={handleSaveMember} 
            variant="contained"
            startIcon={<SaveIcon />}
          >
            {editingMember && partyMembers.some(m => m.id === editingMember.id) ? 'Update' : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* View Member Details Dialog */}
      <Dialog
        open={showViewMemberDialog}
        onClose={() => {
          setShowViewMemberDialog(false);
          setViewingMember(null);
        }}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {viewingMember?.characterName}
            {viewingMember?.shareLink && (
              <Chip 
                label="Live Stats Linked" 
                size="small" 
                color="success" 
                icon={<GroupIcon />}
              />
            )}
          </Box>
        </DialogTitle>
        <DialogContent>
          {viewingMember && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {/* Basic Info */}
              <Box>
                <Typography variant="h6" gutterBottom>Basic Information</Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                  <Box>
                    <Typography variant="caption" color="text.secondary">Character Name</Typography>
                    <Typography variant="body1">{viewingMember.characterName}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">Player Name</Typography>
                    <Typography variant="body1">{viewingMember.playerName || 'N/A'}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">Species</Typography>
                    <Typography variant="body1">{viewingMember.species}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">Level</Typography>
                    <Typography variant="body1">{viewingMember.level}</Typography>
                  </Box>
                  {viewingMember.role && (
                    <Box sx={{ gridColumn: '1 / -1' }}>
                      <Typography variant="caption" color="text.secondary">Role</Typography>
                      <Typography variant="body1">{viewingMember.role}</Typography>
                    </Box>
                  )}
                  {viewingMember.notes && (
                    <Box sx={{ gridColumn: '1 / -1' }}>
                      <Typography variant="caption" color="text.secondary">Notes</Typography>
                      <Typography variant="body1">{viewingMember.notes}</Typography>
                    </Box>
                  )}
                </Box>
              </Box>

              {/* Combat Stats */}
              {viewingMember.linkedStats && (
                <>
                  <Box>
                    <Typography variant="h6" gutterBottom>Combat Stats</Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {/* XP */}
                      <Box>
                        <Typography variant="caption" color="text.secondary">Experience</Typography>
                        <Typography variant="body1">{viewingMember.linkedStats.xp} XP</Typography>
                      </Box>

                      {/* Health */}
                      <Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                          <Typography variant="caption" color="text.secondary">Health</Typography>
                          <Typography variant="caption">{viewingMember.linkedStats.stats.health.current} / {viewingMember.linkedStats.stats.health.max}</Typography>
                        </Box>
                        <Box sx={{ 
                          width: '100%', 
                          height: 20, 
                          backgroundColor: 'var(--ws-error-bg)', 
                          borderRadius: 1,
                          overflow: 'hidden'
                        }}>
                          <Box sx={{ 
                            width: `${Math.min((viewingMember.linkedStats.stats.health.current / viewingMember.linkedStats.stats.health.max) * 100, 100)}%`, 
                            height: '100%', 
                            backgroundColor: 'var(--ws-error)',
                            transition: 'width 0.3s ease'
                          }} />
                        </Box>
                      </Box>

                      {/* Stamina */}
                      <Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                          <Typography variant="caption" color="text.secondary">Stamina</Typography>
                          <Typography variant="caption">{viewingMember.linkedStats.stats.stamina.current} / {viewingMember.linkedStats.stats.stamina.max}</Typography>
                        </Box>
                        <Box sx={{ 
                          width: '100%', 
                          height: 20, 
                          backgroundColor: 'var(--ws-success-bg)', 
                          borderRadius: 1,
                          overflow: 'hidden'
                        }}>
                          <Box sx={{ 
                            width: `${Math.min((viewingMember.linkedStats.stats.stamina.current / viewingMember.linkedStats.stats.stamina.max) * 100, 100)}%`, 
                            height: '100%', 
                            backgroundColor: 'var(--ws-success)',
                            transition: 'width 0.3s ease'
                          }} />
                        </Box>
                      </Box>

                      {/* Other Stats */}
                      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 2 }}>
                        <Box>
                          <Typography variant="caption" color="text.secondary">Defence</Typography>
                          <Typography variant="h6">{viewingMember.linkedStats.stats.defence}</Typography>
                        </Box>
                        <Box>
                          <Typography variant="caption" color="text.secondary">Regen</Typography>
                          <Typography variant="h6">{viewingMember.linkedStats.stats.regen}</Typography>
                        </Box>
                        <Box>
                          <Typography variant="caption" color="text.secondary">Speed</Typography>
                          <Typography variant="h6">{viewingMember.linkedStats.stats.speed}</Typography>
                        </Box>
                      </Box>
                    </Box>
                  </Box>

                  {/* Known Words */}
                  {viewingMember.linkedStats.words && viewingMember.linkedStats.words.length > 0 && (
                    <Box>
                      <Typography variant="h6" gutterBottom>Known Words ({viewingMember.linkedStats.words.length})</Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                        {viewingMember.linkedStats.words.map((word: string, index: number) => (
                          <Chip key={index} label={word} size="small" variant="outlined" />
                        ))}
                      </Box>
                    </Box>
                  )}

                  {/* Link Status */}
                  <Box>
                    <Typography variant="h6" gutterBottom>Link Status</Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      {viewingMember.lastFetched && (
                        <Box>
                          <Typography variant="caption" color="text.secondary">Last Updated</Typography>
                          <Typography variant="body2">
                            {new Date(viewingMember.lastFetched).toLocaleString()}
                          </Typography>
                        </Box>
                      )}
                      {viewingMember.shareLink && (
                        <Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                            <Typography variant="caption" color="text.secondary">Share Link</Typography>
                            <Button 
                              size="small" 
                              onClick={() => setShowShareLink(!showShareLink)}
                              sx={{ minWidth: 'auto', p: 0.5, fontSize: '0.7rem' }}
                            >
                              {showShareLink ? 'Hide' : 'Show'}
                            </Button>
                          </Box>
                          {showShareLink && (
                            <Typography 
                              variant="body2" 
                              sx={{ 
                                wordBreak: 'break-all',
                                fontSize: '0.75rem',
                                color: 'text.secondary',
                                p: 1,
                                backgroundColor: 'action.hover',
                                borderRadius: 1
                              }}
                            >
                              {viewingMember.shareLink}
                            </Typography>
                          )}
                        </Box>
                      )}
                    </Box>
                  </Box>
                </>
              )}

              {/* No Linked Stats */}
              {!viewingMember.linkedStats && (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Typography variant="body1" color="text.secondary">
                    No linked stats available. Add a share link to this party member to view live stats.
                  </Typography>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          {viewingMember?.shareLink && (
            <Button 
              onClick={handleRefreshViewMemberStats}
              startIcon={<TbRefresh />}
              color="primary"
            >
              Refresh Stats
            </Button>
          )}
          <Button onClick={() => {
            setShowViewMemberDialog(false);
            setViewingMember(null);
            setShowShareLink(false);
          }}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* GM Full Character Profile Dialog */}
      <Dialog
        open={profileDialogCharId !== null}
        onClose={() => { setProfileDialogCharId(null); setProfileData(null); setProfileError(null); }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {profileData ? `${profileData.name} — Full Profile` : 'Character Profile'}
        </DialogTitle>
        <DialogContent dividers>
          {profileLoading && <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>}
          {profileError && <Alert severity="error">{profileError}</Alert>}
          {profileData && !profileLoading && (() => {
            const p = profileData;
            const notesText = typeof p.notes === 'string' ? p.notes
              : p.notes && typeof p.notes === 'object' && 'text' in (p.notes as Record<string,unknown>) ? String((p.notes as Record<string,unknown>).text)
              : p.notes ? JSON.stringify(p.notes) : null;
            const inventoryItems: Array<{name?: string; quantity?: number; description?: string}> = Array.isArray(p.inventory) ? p.inventory as Array<{name?: string; quantity?: number; description?: string}> : [];
            const skills: Array<{name?: string; description?: string}> = Array.isArray(p.learnedSkills) ? p.learnedSkills as Array<{name?: string; description?: string}> : [];
            const abilities: Array<{name?: string; description?: string}> = Array.isArray(p.specialCombatAbilities) ? p.specialCombatAbilities as Array<{name?: string; description?: string}> : [];
            return (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {/* Basic info */}
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>Overview</Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {p.species && <Chip size="small" label={p.species} />}
                    {p.level != null && <Chip size="small" label={`Lv ${p.level}`} />}
                    {p.xp != null && <Chip size="small" label={`${p.xp} XP`} variant="outlined" />}
                    {p.age != null && p.age > 0 && <Chip size="small" label={`Age ${p.age}`} variant="outlined" />}
                    {p.credits != null && p.credits > 0 && <Chip size="small" label={`${p.credits} credits`} color="success" variant="outlined" />}
                    {p.channelingStone && <Chip size="small" label={`Stone: ${p.channelingStone}`} color="primary" variant="outlined" />}
                  </Box>
                </Box>

                {/* Stats */}
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>Stats</Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {p.currentHealth != null && <Chip size="small" label={`HP ${p.currentHealth}/${p.maxHealth}`} color={p.currentHealth <= (p.maxHealth ?? 1) * 0.3 ? 'error' : 'default'} variant="outlined" />}
                    {p.currentStamina != null && <Chip size="small" label={`SP ${p.currentStamina}/${p.maxStamina}`} variant="outlined" />}
                    {p.defense != null && <Chip size="small" label={`DEF ${p.defense}`} variant="outlined" />}
                    {p.regenerationRate != null && <Chip size="small" label={`REGEN ${p.regenerationRate}`} variant="outlined" />}
                    {p.speed != null && <Chip size="small" label={`SPD ${p.speed}`} variant="outlined" />}
                    {p.shield && <Chip size="small" label="Shield" color="info" variant="outlined" />}
                  </Box>
                </Box>

                {/* Words */}
                {p.words && p.words.length > 0 && (
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>Known Words ({p.words.length}/{p.wordsNum ?? p.words.length})</Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                      {p.words.map((w, i) => <Chip key={i} size="small" label={String(w)} color="primary" variant="outlined" />)}
                    </Box>
                  </Box>
                )}

                {/* Skills */}
                {skills.length > 0 && (
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>Skills ({skills.length})</Typography>
                    <List dense disablePadding>
                      {skills.map((s, i) => (
                        <ListItem key={i} disablePadding sx={{ py: 0.25 }}>
                          <ListItemText primary={s.name ?? `Skill ${i + 1}`} secondary={s.description} />
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                )}

                {/* Special combat abilities */}
                {abilities.length > 0 && (
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>Abilities ({abilities.length})</Typography>
                    <List dense disablePadding>
                      {abilities.map((a, i) => (
                        <ListItem key={i} disablePadding sx={{ py: 0.25 }}>
                          <ListItemText primary={a.name ?? `Ability ${i + 1}`} secondary={a.description} />
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                )}

                {/* Inventory */}
                {inventoryItems.length > 0 && (
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>Inventory ({inventoryItems.length} items)</Typography>
                    <List dense disablePadding>
                      {inventoryItems.map((item, i) => (
                        <ListItem key={i} disablePadding sx={{ py: 0.25 }}>
                          <ListItemText
                            primary={`${item.name ?? `Item ${i + 1}`}${item.quantity != null && item.quantity > 1 ? ` ×${item.quantity}` : ''}`}
                            secondary={item.description}
                          />
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                )}

                {/* Notes */}
                {notesText && (
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>Notes</Typography>
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', color: 'text.secondary' }}>{notesText}</Typography>
                  </Box>
                )}

                {/* Empty state */}
                {skills.length === 0 && abilities.length === 0 && inventoryItems.length === 0 && !notesText && !(p.words?.length) && (
                  <Typography variant="body2" color="text.secondary">No additional data recorded for this character.</Typography>
                )}
              </Box>
            );
          })()}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setProfileDialogCharId(null); setProfileData(null); setProfileError(null); }}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PeopleSubPage;
