import React, { useState, useEffect, useMemo } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Typography,
  Checkbox,
  Alert,
  Tooltip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
  IconButton,
  Box
} from '@mui/material';
import { Add as AddIcon, Refresh as RefreshIcon } from '@mui/icons-material';
import { useParty } from '../contexts/PartyContext';
import { PartyMember } from '../../types/Party';
import { useCachedData } from '../../hooks/useCachedData';
import { loadPeopleFromDrive } from '../../logic/utils/peopleUtils';
import { PeopleData } from '../../types/People';
import logger from '../../utils/logger';

interface PartyMemberSelectionDialogProps {
  open: boolean;
  onClose: () => void;
  onAddMembers: (members: PartyMember[]) => void;
}

const PartyMemberSelectionDialog: React.FC<PartyMemberSelectionDialogProps> = ({
  open,
  onClose,
  onAddMembers
}) => {
  const { party, refreshParty } = useParty();
  const [selectedMembers, setSelectedMembers] = useState<PartyMember[]>([]);
  const [selectedPeopleParty, setSelectedPeopleParty] = useState<string>('');
  const [selectedPeopleMembers, setSelectedPeopleMembers] = useState<string[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Load People data to check for GM-created parties
  const {
    data: peopleData,
    loading: peopleLoading,
    refresh: refreshPeopleData
  } = useCachedData(loadPeopleFromDrive, { 
    cacheKey: 'people-data',
    cacheDuration: 5 * 60 * 1000
  });

  const peoples = useMemo(() => (peopleData as PeopleData) || { npcs: [], parties: [] }, [peopleData]);

  // Manual refresh function
  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      logger.debug('Manual refresh started');
      
      // Refresh both party data and people data in parallel
      const refreshPromises = [];
      
      // Try to refresh party data if we have a party loaded
      if (party?.id) {
        logger.debug('Refreshing party with ID:', party.id);
        refreshPromises.push(refreshParty(party.id));
      } else {
        logger.debug('No party loaded, attempting general refresh');
        refreshPromises.push(refreshParty());
      }
      
      // Refresh people data to get latest GM-created parties
      logger.debug('Refreshing people data');
      refreshPromises.push(refreshPeopleData());
      
      await Promise.allSettled(refreshPromises);
      
      logger.debug('Manual refresh completed');
    } catch (error) {
      logger.error('Manual refresh failed:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Debug logging and refresh party data when dialog opens
  useEffect(() => {
    if (open) {
      logger.debug('PartyMemberSelectionDialog opened');
      logger.debug('Dialog debug data:', {
        hasParty: !!party,
        partyId: party?.id,
        partyName: party?.name,
        membersCount: party?.members?.length || 0,
        partyMembers: party?.members?.map(m => ({ id: m.id, name: m.name })) || []
      });
      
      // Refresh party data to ensure we have the latest members
      refreshParty().then(() => {
        logger.debug('Party refreshed for dialog');
      }).catch((error) => {
        logger.debug('Party refresh failed in dialog:', error);
      });
      
      logger.debug('Party data:', party);
      logger.debug('Party members:', party?.members);
      logger.debug('Members count:', party?.members?.length || 0);
      logger.debug('People data:', peoples);
      logger.debug('People parties count:', peoples.parties?.length || 0);
      logger.debug('People parties:', peoples.parties);
    }
  }, [open, party, peoples, refreshParty]);

  // Default to most recently updated GM party when dialog opens
  useEffect(() => {
    if (open && peoples.parties && peoples.parties.length > 0 && !selectedPeopleParty) {
      // Sort parties by updatedAt descending (most recent first)
      const sortedParties = [...peoples.parties].sort((a, b) => {
        const dateA = new Date(a.updatedAt).getTime();
        const dateB = new Date(b.updatedAt).getTime();
        return dateB - dateA; // Most recent first
      });
      
      // Set the most recently updated party as default
      setSelectedPeopleParty(sortedParties[0].id);
    }
  }, [open, peoples.parties, selectedPeopleParty]);

  const handleMemberToggle = (member: PartyMember) => {
    setSelectedMembers(prev => {
      const isSelected = prev.some(m => m.id === member.id);
      if (isSelected) {
        return prev.filter(m => m.id !== member.id);
      } else {
        return [...prev, member];
      }
    });
  };

  const handleSelectAllCharacterMembers = () => {
    if (!party?.members) return;
    
    const allSelected = party.members.every(member => 
      selectedMembers.some(m => m.id === member.id)
    );
    
    if (allSelected) {
      // Deselect all character party members
      setSelectedMembers(prev => 
        prev.filter(selected => 
          !party.members.some(member => member.id === selected.id)
        )
      );
    } else {
      // Select all character party members
      setSelectedMembers(prev => {
        const newMembers = party.members.filter(member => 
          !prev.some(selected => selected.id === member.id)
        );
        return [...prev, ...newMembers];
      });
    }
  };

  const handlePeopleMemberToggle = (memberId: string) => {
    setSelectedPeopleMembers(prev => {
      const isSelected = prev.includes(memberId);
      if (isSelected) {
        return prev.filter(id => id !== memberId);
      } else {
        return [...prev, memberId];
      }
    });
  };

  const handleSelectAllPeopleMembers = () => {
    if (!selectedPeoplePartyData?.members) return;
    
    const allSelected = selectedPeoplePartyData.members.every(member => 
      selectedPeopleMembers.includes(member.id)
    );
    
    if (allSelected) {
      // Deselect all people party members
      setSelectedPeopleMembers([]);
    } else {
      // Select all people party members
      setSelectedPeopleMembers(selectedPeoplePartyData.members.map(member => member.id));
    }
  };

  const handleAddMembers = () => {
    let membersToAdd: PartyMember[] = [...selectedMembers];
    
    // Convert selected people party members to PartyMember format
    if (selectedPeopleParty && selectedPeopleMembers.length > 0) {
      const peopleParty = peoples.parties.find(p => p.id === selectedPeopleParty);
      if (peopleParty) {
        const convertedMembers: PartyMember[] = selectedPeopleMembers.map(memberId => {
          const member = peopleParty.members.find(m => m.id === memberId);
          if (member) {
            return {
              id: member.characterId || member.id,
              name: member.characterName,
              owner: member.playerName,
              joinedAt: new Date().toISOString(),
              // Include linked stats data if available
              linkedStats: member.linkedStats,
              shareFileId: member.shareFileId,
              lastFetched: member.lastFetched
            };
          }
          return null;
        }).filter(Boolean) as PartyMember[];
        
        membersToAdd = [...membersToAdd, ...convertedMembers];
      }
    }
    
    onAddMembers(membersToAdd);
    setSelectedMembers([]);
    setSelectedPeopleMembers([]);
    setSelectedPeopleParty('');
    onClose();
  };

  const handleClose = () => {
    setSelectedMembers([]);
    setSelectedPeopleMembers([]);
    setSelectedPeopleParty('');
    onClose();
  };

  const hasCharacterPartyMembers = party && party.members.length > 0;
  const hasPeopleParties = peoples.parties && peoples.parties.length > 0;
  const selectedPeoplePartyData = peoples.parties?.find(p => p.id === selectedPeopleParty);
  const totalSelectedCount = selectedMembers.length + selectedPeopleMembers.length;

  if (peopleLoading) {
    return (
      <Dialog open={open} onClose={handleClose}>
        <DialogTitle>Add Party Members</DialogTitle>
        <DialogContent>
          <Typography>Loading party data...</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Close</Button>
        </DialogActions>
      </Dialog>
    );
  }

  if (!hasCharacterPartyMembers && !hasPeopleParties) {
    return (
      <Dialog open={open} onClose={handleClose}>
        <DialogTitle>Add Party Members</DialogTitle>
        <DialogContent>
          <Alert severity="info">
            No party members available. You can either:
            <br />• Join a character party in the Party tab
            <br />• Create a party with members in Game Master → People → Parties
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Close</Button>
        </DialogActions>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          Add Party Members to Initiative
          <Tooltip title="Refresh party data">
            <IconButton 
              onClick={handleManualRefresh} 
              disabled={isRefreshing}
              size="small"
            >
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </DialogTitle>
      
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Select party members to add to the initiative tracker:
        </Typography>
        
        {/* Character Party Members */}
        {hasCharacterPartyMembers && (
          <>
            <Typography variant="h6" sx={{ mb: 1 }}>
              Character Party Members
            </Typography>
            
            {/* Select All Character Members */}
            <ListItem disablePadding sx={{ backgroundColor: 'var(--ws-surface-hover)', borderRadius: 1, mb: 1 }}>
              <ListItemButton onClick={handleSelectAllCharacterMembers}>
                <Checkbox
                  checked={party!.members.length > 0 && party!.members.every(member => 
                    selectedMembers.some(m => m.id === member.id)
                  )}
                  indeterminate={
                    selectedMembers.some(selected => 
                      party!.members.some(member => member.id === selected.id)
                    ) && !party!.members.every(member => 
                      selectedMembers.some(m => m.id === member.id)
                    )
                  }
                  tabIndex={-1}
                  disableRipple
                  sx={{ mr: 1 }}
                />
                <ListItemText
                  primary={
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      Select All ({party!.members.length} members)
                    </Typography>
                  }
                />
              </ListItemButton>
            </ListItem>
            
            <List>
              {party!.members.map((member) => {
                const isSelected = selectedMembers.some(m => m.id === member.id);
                
                return (
                  <ListItem key={member.id} disablePadding>
                    <ListItemButton onClick={() => handleMemberToggle(member)}>
                      <Checkbox
                        checked={isSelected}
                        tabIndex={-1}
                        disableRipple
                        sx={{ mr: 1 }}
                      />
                      <ListItemText
                        primary={member.name}
                        secondary={
                          <>
                            <span style={{ display: 'block', fontSize: '0.875rem', color: 'var(--ws-text-secondary)' }}>
                              Joined: {new Date(member.joinedAt).toLocaleDateString()}
                            </span>
                            {member.owner && (
                              <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--ws-text-secondary)' }}>
                                Player: {member.owner}
                              </span>
                            )}
                          </>
                        }
                      />
                    </ListItemButton>
                  </ListItem>
                );
              })}
            </List>
          </>
        )}

        {/* People Party Members */}
        {hasPeopleParties && (
          <>
            {hasCharacterPartyMembers && <Divider sx={{ my: 2 }} />}
            <Typography variant="h6" sx={{ mb: 1 }}>
              GM Party Members
            </Typography>
            
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Select Party</InputLabel>
              <Select
                value={selectedPeopleParty}
                label="Select Party"
                onChange={(e) => {
                  setSelectedPeopleParty(e.target.value);
                  setSelectedPeopleMembers([]); // Clear member selection when party changes
                }}
              >
                {peoples.parties.map((party) => (
                  <MenuItem key={party.id} value={party.id}>
                    {party.name} ({party.members.length} members)
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {selectedPeopleParty && selectedPeoplePartyData && (
              <>
                {/* Select All People Members */}
                <ListItem disablePadding sx={{ backgroundColor: 'var(--ws-surface-hover)', borderRadius: 1, mb: 1 }}>
                  <ListItemButton onClick={handleSelectAllPeopleMembers}>
                    <Checkbox
                      checked={selectedPeoplePartyData.members.length > 0 && selectedPeoplePartyData.members.every(member => 
                        selectedPeopleMembers.includes(member.id)
                      )}
                      indeterminate={
                        selectedPeopleMembers.length > 0 && 
                        !selectedPeoplePartyData.members.every(member => 
                          selectedPeopleMembers.includes(member.id)
                        )
                      }
                      tabIndex={-1}
                      disableRipple
                      sx={{ mr: 1 }}
                    />
                    <ListItemText
                      primary={
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                          Select All ({selectedPeoplePartyData.members.length} members)
                        </Typography>
                      }
                    />
                  </ListItemButton>
                </ListItem>
                
                <List>
                  {selectedPeoplePartyData.members.map((member) => {
                    const isSelected = selectedPeopleMembers.includes(member.id);
                    
                    return (
                      <ListItem key={member.id} disablePadding sx={{ mb: 1 }}>
                        <ListItemButton 
                          onClick={() => handlePeopleMemberToggle(member.id)}
                          sx={{ 
                            backgroundColor: 'background.paper',
                            borderRadius: 1,
                            border: '1px solid',
                            borderColor: 'divider',
                            '&:hover': {
                              backgroundColor: 'action.hover'
                            }
                          }}
                        >
                          <Checkbox
                            checked={isSelected}
                            tabIndex={-1}
                            disableRipple
                            sx={{ mr: 1 }}
                          />
                          <ListItemText
                            primary={member.characterName}
                            secondary={
                              <>
                                <span style={{ display: 'block', fontSize: '0.875rem' }}>
                                  {member.species}, Level {member.level}
                                </span>
                                {member.playerName && (
                                  <span style={{ display: 'block', fontSize: '0.75rem' }}>
                                    Player: {member.playerName}
                                  </span>
                                )}
                                {member.role && (
                                  <span style={{ display: 'block', fontSize: '0.75rem' }}>
                                    • Role: {member.role}
                                  </span>
                                )}
                              </>
                            }
                          />
                        </ListItemButton>
                      </ListItem>
                    );
                  })}
                </List>
              </>
            )}
          </>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose}>Cancel</Button>
        <Tooltip title={totalSelectedCount === 0 ? "Please select at least one party member" : ""}>
          <span>
            <Button 
              onClick={handleAddMembers}
              variant="contained"
              disabled={totalSelectedCount === 0}
              startIcon={<AddIcon />}
            >
              Add {totalSelectedCount > 1 ? `${totalSelectedCount} Members` : 'Member'}
            </Button>
          </span>
        </Tooltip>
      </DialogActions>
    </Dialog>
  );
};

export default PartyMemberSelectionDialog;
