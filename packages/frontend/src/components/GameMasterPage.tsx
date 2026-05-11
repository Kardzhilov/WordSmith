import React, { useState, useEffect, useRef, useContext } from 'react';
import { Box, Typography, Container, Tabs, Tab, Paper, Alert, CircularProgress } from '@mui/material';
import styles from './GameMasterPage.module.css';
import BestiarySubPage from './GameMasterComponents/BestiarySubPage';
import NotesSubPage from './GameMasterComponents/NotesSubPage';
import PeopleSubPage from './GameMasterComponents/PeopleSubPage';
import CombatSubPage from './GameMasterComponents/CombatSubPage';
import { ensureGameMasterFolderExists } from '../logic/utils/driveFolderUtils';
import { NativeAuthContext } from './contexts/NativeAuthContext';
import { AuthContext } from './contexts/AuthContextProvider';
import logger from '../utils/logger';

const GameMasterPage: React.FC = () => {
  const [currentTab, setCurrentTab] = useState(0);
  const [folderCreationStatus, setFolderCreationStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [folderError, setFolderError] = useState<string | null>(null);
  const folderCreationInProgress = useRef(false);
  const { user: nativeUser } = useContext(NativeAuthContext);
  const { isSignedIn } = useContext(AuthContext);

  // Create GameMaster folder on component mount (Drive users only)
  useEffect(() => {
    // Native users store data in the API — no Drive folder needed
    if (nativeUser && !isSignedIn) {
      setFolderCreationStatus('success');
      return;
    }

    const createGameMasterFolder = async () => {
      // Prevent duplicate calls
      if (folderCreationInProgress.current) {
        return;
      }

      try {
        folderCreationInProgress.current = true;
        setFolderCreationStatus('loading');
        await ensureGameMasterFolderExists();
        setFolderCreationStatus('success');
        logger.debug('GameMaster folder is ready');
      } catch (error) {
        logger.error('Failed to create GameMaster folder:', error);
        setFolderCreationStatus('error');
        setFolderError(error instanceof Error ? error.message : 'Failed to create GameMaster folder');
      } finally {
        folderCreationInProgress.current = false;
      }
    };

    createGameMasterFolder();
  }, []);

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setCurrentTab(newValue);
  };

  const renderSubPage = () => {
    switch (currentTab) {
      case 0:
        return <BestiarySubPage />;
      case 1:
        return <NotesSubPage />;
      case 2:
        return <PeopleSubPage />;
      case 3:
        return <CombatSubPage />;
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
        
        {/* Show folder creation status */}
        {folderCreationStatus === 'loading' && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <CircularProgress size={20} />
            <Typography variant="body2">Setting up your Game Master workspace...</Typography>
          </Box>
        )}
        
        {folderCreationStatus === 'error' && folderError && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            Warning: Could not set up Game Master workspace in Google Drive. 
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
            <Tab label="Notes" id="gm-tab-1" aria-controls="gm-tabpanel-1" />
            <Tab label="People" id="gm-tab-2" aria-controls="gm-tabpanel-2" />
            <Tab label="Combat" id="gm-tab-3" aria-controls="gm-tabpanel-3" />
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
