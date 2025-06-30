import React, { useState } from 'react';
import { Box, Typography, Container, Tabs, Tab, Paper } from '@mui/material';
import styles from './GameMasterPage.module.css';
import BestiarySubPage from './GameMasterComponents/BestiarySubPage';
import NotesSubPage from './GameMasterComponents/NotesSubPage';
import PeopleSubPage from './GameMasterComponents/PeopleSubPage';
import CombatSubPage from './GameMasterComponents/CombatSubPage';

const GameMasterPage: React.FC = () => {
  const [currentTab, setCurrentTab] = useState(0);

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
        
        <Paper elevation={1} sx={{ mb: 3 }}>
          <Tabs 
            value={currentTab} 
            onChange={handleTabChange} 
            centered
            sx={{ borderBottom: 1, borderColor: 'divider' }}
          >
            <Tab label="Bestiary" />
            <Tab label="Notes" />
            <Tab label="People" />
            <Tab label="Combat" />
          </Tabs>
        </Paper>

        <Box className={styles.subPageContainer}>
          {renderSubPage()}
        </Box>
      </Box>
    </Container>
  );
};

export default GameMasterPage;
