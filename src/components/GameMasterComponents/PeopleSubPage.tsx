import React, { useState, useEffect, useCallback, useRef } from 'react';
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
} from '@mui/icons-material';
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
  const [tabValue, setTabValue] = useState(0);
  const [peopleData, setPeopleData] = useState<PeopleData>({ npcs: [], parties: [] });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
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
  
  // Debounced save
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Search and sort states
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [sortBy, setSortBy] = useState<'alphabetical' | 'country' | 'lastCreated'>('lastCreated');

  // Use cached data for people
  const {
    data: cachedPeopleData,
    loading,
    error: cacheError
  } = useCachedData(loadPeopleFromDrive, { 
    cacheKey: 'people-data',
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
      await savePeopleToDrive(data);
      setHasUnsavedChanges(false);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save people data');
    } finally {
      setSaving(false);
    }
  }, []);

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
    } catch (err) {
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

  const handleSaveMember = () => {
    if (!editingMember || !editingMember.characterName) {
      setError('Character name is required');
      return;
    }

    const updatedMembers = [...partyMembers];
    const existingIndex = updatedMembers.findIndex(m => m.id === editingMember.id);
    
    if (existingIndex >= 0) {
      updatedMembers[existingIndex] = editingMember;
    } else {
      updatedMembers.push(editingMember);
    }

    setPartyMembers(updatedMembers);
    handleCloseMemberDialog();
  };

  const handleDeleteMember = (memberId: string) => {
    const updatedMembers = partyMembers.filter(m => m.id !== memberId);
    setPartyMembers(updatedMembers);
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
        case 'country':
          const locationA = a.location || '';
          const locationB = b.location || '';
          if (locationA === locationB) {
            return a.name.localeCompare(b.name);
          }
          return locationA.localeCompare(locationB);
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
            label={`Parties (${peopleData.parties.length})`} 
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
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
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
                            <Typography variant="subtitle1" fontWeight="bold">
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
                            {member.notes && (
                              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                {member.notes}
                              </Typography>
                            )}
                          </Box>
                          <Box>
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
                  inputProps={{ min: 1, max: 20 }}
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
    </Box>
  );
};

export default PeopleSubPage;
