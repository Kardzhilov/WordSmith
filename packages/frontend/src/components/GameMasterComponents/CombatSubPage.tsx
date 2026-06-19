import React, { useState, useEffect } from 'react';
import { Box, Paper } from '@mui/material';
import InitiativeTracker from './InitiativeTracker';
import BatchMonsterSelectionDialog from './BatchMonsterSelectionDialog';
import PartyMemberSelectionDialog from './PartyMemberSelectionDialog';
import ParticipantDetailView from './ParticipantDetailView';
import { useParty } from '../contexts/PartyContext';
import { CombinedMonster } from '../../services/monsterService';
import { PartyMember } from '../../types/Party';
import { InitiativeEntry, StartCombatParticipant } from '../../types/Combat';
import logger from '../../utils/logger';

interface CombatSubPageProps {
  encounterCombatantsToAdd?: StartCombatParticipant[] | null;
  onEncounterCombatantsAdded?: () => void;
}

const CombatSubPage: React.FC<CombatSubPageProps> = ({ encounterCombatantsToAdd, onEncounterCombatantsAdded }) => {
  const [monsterDialogOpen, setMonsterDialogOpen] = useState(false);
  const [partyDialogOpen, setPartyDialogOpen] = useState(false);
  const [monstersToAdd, setMonstersToAdd] = useState<Array<{ monster: CombinedMonster; quantity: number }> | null>(null);
  const [combatantsToAdd, setCombatantsToAdd] = useState<StartCombatParticipant[] | null>(null);
  const [membersToAdd, setMembersToAdd] = useState<PartyMember[] | null>(null);
  const [selectedParticipant, setSelectedParticipant] = useState<InitiativeEntry | null>(null);
  const [isManualSelection, setIsManualSelection] = useState(false);
  const [externalParticipantUpdate, setExternalParticipantUpdate] = useState<InitiativeEntry | null>(null);

  const handleParticipantDetailUpdate = React.useCallback((updatedParticipant: InitiativeEntry) => {
    setSelectedParticipant(updatedParticipant);
    setExternalParticipantUpdate(updatedParticipant);
    setTimeout(() => setExternalParticipantUpdate(null), 100);
    handleParticipantUpdate(updatedParticipant);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- handleParticipantUpdate is a non-memoized handler; the callback's state setters above already handle the critical updates
  }, []);

  const { refreshParty } = useParty();

  useEffect(() => {
    if (encounterCombatantsToAdd && encounterCombatantsToAdd.length > 0) {
      setCombatantsToAdd(encounterCombatantsToAdd);
      onEncounterCombatantsAdded?.();
    }
  }, [encounterCombatantsToAdd, onEncounterCombatantsAdded]);

  useEffect(() => {
    const loadData = async () => {
      try {
        await refreshParty();
      } catch (error) {
        logger.debug('Party refresh failed in Combat tab:', error);
      }
    };

    loadData();
  }, [refreshParty]);

  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (!document.hidden) {
        logger.debug('Combat tab became visible, refreshing party data');
        try {
          await refreshParty();
        } catch (error) {
          logger.debug('Party refresh failed on visibility change:', error);
        }
      }
    };

    const handleFocus = async () => {
      logger.debug('Combat tab received focus, refreshing party data');
      try {
        await refreshParty();
      } catch (error) {
        logger.debug('Party refresh failed on focus:', error);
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
    try {
      await refreshParty();
    } catch (error) {
      logger.debug('Party refresh failed before opening dialog:', error);
    }
    setPartyDialogOpen(true);
  };

  const handleAddMonsters = () => {
    setMonsterDialogOpen(true);
  };

  const handleAddMonstersBatch = (selections: Array<{ monster: CombinedMonster; quantity: number }>) => {
    setMonstersToAdd(selections);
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

  const handleParticipantSelect = (participant: InitiativeEntry) => {
    setSelectedParticipant(participant);
    setIsManualSelection(true); // Mark as manual selection
  };

  const handleParticipantUpdate = (participant: InitiativeEntry) => {
    if (selectedParticipant?.id === participant.id) {
      setSelectedParticipant(participant);
    }
  };

  const handleCloseParticipantDetail = () => {
    setSelectedParticipant(null);
    setIsManualSelection(false);
  };

  const handleCurrentTurnChange = (participant: InitiativeEntry | null) => {
    if (!isManualSelection || !selectedParticipant) {
      setSelectedParticipant(participant);
      setIsManualSelection(false); // Reset manual selection flag for auto-focus
    }
  };

  const handleTurnAdvance = () => {
    setIsManualSelection(false);
  };

  return (
    <Box sx={{ height: 'calc(100vh - 200px)', display: 'flex', flexDirection: { xs: 'column', md: 'row' }, p: 2, gap: { xs: 2, md: 0 } }}>

      <Paper
        elevation={1}
        sx={{
          width: { xs: '100%', md: 400 },
          minWidth: { md: 360 },
          height: { xs: 'auto', md: '100%' },
          minHeight: { xs: 300, md: 'auto' },
          borderRadius: { xs: '8px', md: '8px 0 0 8px' },
          borderRight: { xs: 0, md: 1 },
          borderColor: 'divider',
          p: 0,
          overflow: 'hidden'
        }}
      >
        <InitiativeTracker
          onAddCharacters={handleAddCharacters}
          onAddMonsters={handleAddMonsters}
          monstersToAdd={monstersToAdd}
          membersToAdd={membersToAdd}
          encounterCombatantsToAdd={combatantsToAdd}
          onMonstersAdded={handleMonstersAdded}
          onMembersAdded={handleMembersAdded}
          onEncounterCombatantsAdded={() => setCombatantsToAdd(null)}
          onParticipantSelect={handleParticipantSelect}
          onParticipantUpdate={handleParticipantUpdate}
          onCurrentTurnChange={handleCurrentTurnChange}
          onTurnAdvance={handleTurnAdvance}
          externalParticipantUpdate={externalParticipantUpdate}
        />
      </Paper>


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

        <ParticipantDetailView
          participant={selectedParticipant}
          onUpdateParticipant={handleParticipantDetailUpdate}
          onClose={handleCloseParticipantDetail}
        />
      </Paper>


      <BatchMonsterSelectionDialog
        open={monsterDialogOpen}
        onClose={() => setMonsterDialogOpen(false)}
        onAddMonsters={handleAddMonstersBatch}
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
