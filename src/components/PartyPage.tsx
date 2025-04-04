import React, { useState, useEffect } from 'react';
import { Box, Typography, Button, TextField, Tabs, Tab, CircularProgress, Paper, Divider, Alert } from '@mui/material';
import { useParty } from './contexts/PartyContext';
import { useContext } from 'react';
import { AuthContext } from './contexts/AuthContextProvider';
import { ActiveCharacterContext } from './contexts/ActiveCharacter';
import './PartyPage.css';
import PartyMembers from './PartyComponents/PartyMembers';
import PartyQuests from './PartyComponents/PartyQuests';
import PartyLoot from './PartyComponents/PartyLoot';
import PartyNotes from './PartyComponents/PartyNotes';
import CreatePartyForm from './PartyComponents/CreatePartyForm';
import JoinPartyForm from './PartyComponents/JoinPartyForm';
import { handleSignoutClick } from '../logic/utils/gapiUtils';

// Interface for tab panel props
interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

// Tab panel component
function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`party-tabpanel-${index}`}
      aria-labelledby={`party-tab-${index}`}
      {...other}
      className="party-tabpanel"
    >
      {value === index && <Box p={3}>{children}</Box>}
    </div>
  );
}

const PartyPage: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [showJoinParty, setShowJoinParty] = useState(false);
  const [authRefreshStatus, setAuthRefreshStatus] = useState<string | null>(null);
  
  const { 
    party, 
    isLoadingParty, 
    error, 
    createNewParty, 
    joinExistingParty, 
    leaveCurrentParty,
    deleteParty 
  } = useParty();
  
  const { isSignedIn, setIsSignedIn, refreshUserEmail, userEmail } = useContext(AuthContext);
  const { character } = useContext(ActiveCharacterContext);
  
  // Check if the current user is the party creator
  const isPartyCreator = party && userEmail ? party.createdBy === userEmail : false;
  
  // Handle tab change
  const handleTabChange = (event: React.ChangeEvent<{}>, newValue: number) => {
    setTabValue(newValue);
  };
  
  // Handle leave party button click
  const handleLeaveParty = async () => {
    if (window.confirm('Are you sure you want to leave this party? You can rejoin later with the party ID.')) {
      await leaveCurrentParty();
    }
  };

  // Handle delete party button click
  const handleDeleteParty = async () => {
    if (window.confirm('Are you sure you want to DELETE this party? This action cannot be undone!')) {
      if (window.confirm('This will permanently delete the party for ALL members. Are you absolutely sure?')) {
        await deleteParty();
      }
    }
  };

  // Handle auth refresh
  const handleAuthRefresh = async () => {
    try {
      setAuthRefreshStatus('refreshing');
      const email = await refreshUserEmail();
      
      if (email) {
        setAuthRefreshStatus('success');
        setTimeout(() => setAuthRefreshStatus(null), 5000);
      } else {
        setAuthRefreshStatus('failed');
        setTimeout(() => setAuthRefreshStatus(null), 5000);
      }
    } catch (error) {
      setAuthRefreshStatus('failed');
      setTimeout(() => setAuthRefreshStatus(null), 5000);
    }
  };

  // Handle complete sign out and sign in again
  const handleSignOutAndSignIn = () => {
    if (window.confirm('This will sign you out completely. You will need to sign in again. Continue?')) {
      handleSignoutClick(setIsSignedIn);
    }
  };
  
  // If party exists, show party interface
  return (
    <Box className="party-page" sx={{ padding: '16px' }}>
      {!isSignedIn ? (
        <Typography variant="h5" sx={{ textAlign: 'center', mt: 4 }}>
          Please sign in to access party features.
        </Typography>
      ) : !character || !character.id ? (
        <Typography variant="h5" sx={{ textAlign: 'center', mt: 4 }}>
          Please select a character to access party features.
        </Typography>
      ) : isLoadingParty ? (
        <Box className="party-page loading" sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
          <Typography variant="body1" sx={{ mt: 2 }}>
            Loading party data...
          </Typography>
        </Box>
      ) : !party ? (
        <Box className="party-page no-party">
          <Typography variant="h4" sx={{ mb: 3 }}>Party System</Typography>
          
          {error && (
            <Paper elevation={0} className="party-error">
              <Typography color="error">{error}</Typography>
            </Paper>
          )}

          {error && error.includes('Unable to get user email') && (
            <Box sx={{ mb: 3 }}>
              <Alert 
                severity="warning" 
                action={
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button color="inherit" size="small" onClick={handleAuthRefresh}>
                      Refresh Auth
                    </Button>
                    <Button color="inherit" size="small" onClick={handleSignOutAndSignIn}>
                      Sign Out & In
                    </Button>
                  </Box>
                }
              >
                Authentication issue detected. Try refreshing your authentication or sign out and back in.
                {userEmail ? ` Current email: ${userEmail}` : ' No email detected.'}
                {authRefreshStatus === 'refreshing' && ' Refreshing authentication...'}
                {authRefreshStatus === 'success' && ' Authentication refreshed successfully!'}
                {authRefreshStatus === 'failed' && ' Failed to refresh authentication.'}
              </Alert>
            </Box>
          )}
          
          <Box className="party-action-buttons">
            <Button 
              variant={!showJoinParty ? "contained" : "outlined"} 
              onClick={() => setShowJoinParty(false)}
              className="party-button"
            >
              Create Party
            </Button>
            <Button 
              variant={showJoinParty ? "contained" : "outlined"} 
              onClick={() => setShowJoinParty(true)}
              className="party-button"
            >
              Join Party
            </Button>
          </Box>
          
          <Divider sx={{ my: 3 }} />
          
          {showJoinParty ? (
            <JoinPartyForm onJoinParty={joinExistingParty} />
          ) : (
            <CreatePartyForm onCreateParty={createNewParty} />
          )}
        </Box>
      ) : (
        <>
          <Box className="party-header">
            <Box>
              <Typography variant="h4">{party.name}</Typography>
              {party.description && (
                <Typography variant="body1" color="textSecondary">
                  {party.description}
                </Typography>
              )}
            </Box>
            <Box sx={{ display: 'flex', gap: 2 }}>
              {isPartyCreator && (
                <Button 
                  variant="outlined" 
                  color="error" 
                  onClick={handleDeleteParty}
                  className="delete-party-button"
                >
                  Delete Party
                </Button>
              )}
              <Button 
                variant="outlined" 
                color="secondary" 
                onClick={handleLeaveParty}
                className="leave-party-button"
              >
                Leave Party
              </Button>
            </Box>
          </Box>
          
          {error && (
            <Paper elevation={0} className="party-error">
              <Typography color="error">{error}</Typography>
            </Paper>
          )}
          
          <Box className="party-content">
            <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
              <Tabs 
                value={tabValue} 
                onChange={handleTabChange} 
                aria-label="party tabs"
                variant="scrollable"
                scrollButtons="auto"
              >
                <Tab label="Members" />
                <Tab label="Quests" />
                <Tab label="Loot" />
                <Tab label="Notes" />
              </Tabs>
            </Box>
            
            <TabPanel value={tabValue} index={0}>
              <PartyMembers party={party} />
            </TabPanel>
            
            <TabPanel value={tabValue} index={1}>
              <PartyQuests />
            </TabPanel>
            
            <TabPanel value={tabValue} index={2}>
              <PartyLoot />
            </TabPanel>
            
            <TabPanel value={tabValue} index={3}>
              <PartyNotes />
            </TabPanel>
          </Box>
        </>
      )}
    </Box>
  );
};

export default PartyPage; 