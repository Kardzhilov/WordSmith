import React, { useState, useEffect, useContext } from 'react';
import { Box, Typography, Container, Tabs, Tab, Paper, Alert, CircularProgress } from '@mui/material';
import styles from './GameMasterPage.module.css';
import BestiarySubPage from './GameMasterComponents/BestiarySubPage';
import NotesSubPage from './GameMasterComponents/NotesSubPage';
import PeopleSubPage from './GameMasterComponents/PeopleSubPage';
import CombatSubPage from './GameMasterComponents/CombatSubPage';
import EncounterBuilderSubPage from './GameMasterComponents/EncounterBuilderSubPage';
import { NativeAuthContext } from './contexts/NativeAuthContext';
import type { CombinedMonster } from '../services/monsterService';

const GameMasterPage: React.FC = () => {
  const [currentTab, setCurrentTab] = useState(0);
  const [encounterMonstersToAdd, setEncounterMonstersToAdd] = useState<Array<{ monster: CombinedMonster; quantity: number }> | null>(null);
  const [folderCreationStatus, setFolderCreationStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const folderError: string | null = null;
  const { user: nativeUser } = useContext(NativeAuthContext);

  useEffect(() => {
    if (nativeUser) {
      setFolderCreationStatus('success');
      return;
    }
    setFolderCreationStatus('idle');
  }, [nativeUser]);

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setCurrentTab(newValue);
  };

  const renderSubPage = () => {
    switch (currentTab) {
      case 0:
        return <BestiarySubPage />;
      case 1:
        return <EncounterBuilderSubPage onStartCombat={(monsters) => { setEncounterMonstersToAdd(monsters); setCurrentTab(4); }} />;
      case 2:
        return <NotesSubPage />;
      case 3:
        return <PeopleSubPage />;
      case 4:
        return <CombatSubPage encounterMonstersToAdd={encounterMonstersToAdd} onEncounterMonstersAdded={() => setEncounterMonstersToAdd(null)} />;
      default:
        return <BestiarySubPage />;
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box className={styles.gameMasterPage}>
        <Typography variant="h4" component="h1" gutterBottom>
          Game Master Tools
        </Typography>


        {folderCreationStatus === 'loading' && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <CircularProgress size={20} />
            <Typography variant="body2">Setting up your Game Master workspace...</Typography>
          </Box>
        )}

        {folderCreationStatus === 'error' && folderError && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            Warning: Could not set up Game Master workspace.
            Some features may not work properly. Error: {folderError}
          </Alert>
        )}

        <Paper elevation={1} sx={{ mb: 3 }}>
          <Tabs
            value={currentTab}
            onChange={handleTabChange}
            centered
            aria-label="Game Master sections"
            sx={{ borderBottom: 1, borderColor: 'divider' }}
          >
            <Tab label="Bestiary" id="gm-tab-0" aria-controls="gm-tabpanel-0" />
            <Tab label="Encounter Builder" id="gm-tab-1" aria-controls="gm-tabpanel-1" />
            <Tab label="Notes" id="gm-tab-2" aria-controls="gm-tabpanel-2" />
            <Tab label="People" id="gm-tab-3" aria-controls="gm-tabpanel-3" />
            <Tab label="Combat" id="gm-tab-4" aria-controls="gm-tabpanel-4" />
          </Tabs>
        </Paper>

        <Box
          role="tabpanel"
          id={`gm-tabpanel-${currentTab}`}
          aria-labelledby={`gm-tab-${currentTab}`}
          className={styles.subPageContainer}
        >
          {renderSubPage()}
        </Box>
      </Box>
    </Container>
  );
};

export default GameMasterPage;
