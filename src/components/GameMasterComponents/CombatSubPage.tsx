import React, { useState, useEffect } from 'react';
import { Box, Paper } from '@mui/material';
import InitiativeTracker from './InitiativeTracker';
import MonsterSelectionDialog from './MonsterSelectionDialog';
import PartyMemberSelectionDialog from './PartyMemberSelectionDialog';
import { useParty } from '../contexts/PartyContext';
import { CombinedMonster } from '../../services/monsterService';
import { PartyMember } from '../../types/Party';

const CombatSubPage: React.FC = () => {
  const [monsterDialogOpen, setMonsterDialogOpen] = useState(false);
  const [partyDialogOpen, setPartyDialogOpen] = useState(false);
  const [monstersToAdd, setMonstersToAdd] = useState<{ monster: CombinedMonster; quantity: number } | null>(null);
  const [membersToAdd, setMembersToAdd] = useState<PartyMember[] | null>(null);

  // Use party context to ensure party data is loaded and refreshed when this page is active
  const { refreshParty } = useParty();

  // Refresh party data when component mounts to ensure we have latest party info
  useEffect(() => {
    const loadData = async () => {
      try {
        await refreshParty();
      } catch (error) {
        console.log('Party refresh failed in Combat tab:', error);
        // This is OK - user might not be in a party
      }
    };

    loadData();
  }, [refreshParty]);

  // Refresh party data when window/tab becomes visible again
  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (!document.hidden) {
        console.log('Combat tab became visible, refreshing party data');
        try {
          await refreshParty();
        } catch (error) {
          console.log('Party refresh failed on visibility change:', error);
        }
      }
    };

    const handleFocus = async () => {
      console.log('Combat tab received focus, refreshing party data');
      try {
        await refreshParty();
      } catch (error) {
        console.log('Party refresh failed on focus:', error);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [refreshParty]);

  const handleAddCharacters = async () => {
    // Refresh party data before opening the dialog
    try {
      await refreshParty();
    } catch (error) {
      console.log('Party refresh failed before opening dialog:', error);
    }
    setPartyDialogOpen(true);
  };

  const handleAddMonsters = () => {
    setMonsterDialogOpen(true);
  };

  const handleAddMonster = (monster: CombinedMonster, quantity: number) => {
    setMonstersToAdd({ monster, quantity });
    setMonsterDialogOpen(false);
  };

  const handleAddMembers = (members: PartyMember[]) => {
    setMembersToAdd(members);
    setPartyDialogOpen(false);
  };

  const handleMonstersAdded = () => {
    setMonstersToAdd(null);
  };

  const handleMembersAdded = () => {
    setMembersToAdd(null);
  };

  return (
    <Box sx={{ height: 'calc(100vh - 200px)', display: 'flex', p: 2 }}>
      {/* Initiative Tracker - Left Column */}
      <Paper 
        elevation={1} 
        sx={{ 
          width: 400, 
          height: '100%',
          borderRadius: '8px 0 0 8px',
          borderRight: 1,
          borderColor: 'divider',
          p: 0
        }}
      >
        <InitiativeTracker
          onAddCharacters={handleAddCharacters}
          onAddMonsters={handleAddMonsters}
          monstersToAdd={monstersToAdd}
          membersToAdd={membersToAdd}
          onMonstersAdded={handleMonstersAdded}
          onMembersAdded={handleMembersAdded}
        />
      </Paper>

      {/* Main Content Area - Right Side */}
      <Paper 
        elevation={1} 
        sx={{ 
          flex: 1, 
          height: '100%',
          borderRadius: '0 8px 8px 0',
          p: 3,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'background.default'
        }}
      >
        {/* This area can be used for additional combat tools, notes, or battle map in the future */}
        <Box sx={{ textAlign: 'center', color: 'text.secondary' }}>
          <p>Combat Tools</p>
          <p>Additional features like damage tracking, condition management, or battle maps can be added here.</p>
        </Box>
      </Paper>

      {/* Dialogs */}
      <MonsterSelectionDialog
        open={monsterDialogOpen}
        onClose={() => setMonsterDialogOpen(false)}
        onAddMonster={handleAddMonster}
      />
      
      <PartyMemberSelectionDialog
        open={partyDialogOpen}
        onClose={() => setPartyDialogOpen(false)}
        onAddMembers={handleAddMembers}
      />
    </Box>
  );
};

export default CombatSubPage;
