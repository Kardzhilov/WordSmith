import React, { useState, useEffect } from 'react';
import { Box, Typography, Button, TextField, Tabs, Tab, CircularProgress, Paper, Divider, Alert } from '@mui/material';
import { useParty } from './contexts/PartyContext';
import { useContext } from 'react';
import { AuthContext } from './contexts/AuthContextProvider';
import { ActiveCharacterContext } from './contexts/ActiveCharacter';
import './PartyPage.css';
import PartyQuests from './PartyComponents/PartyQuests';
import PartyLoot from './PartyComponents/PartyLoot';
import PartyNotes from './PartyComponents/PartyNotes';
import PartyMembers from './PartyComponents/PartyMembers';
import CreatePartyForm from './PartyComponents/CreatePartyForm';
import JoinPartyForm from './PartyComponents/JoinPartyForm';
import MorePartyOptions from './PartyComponents/MorePartyOptions';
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
      className="party-tabpanel"
      {...other}
    >
      {value === index && (
        <Box p={2} sx={{ overflow: 'auto' }}>
          {children}
        </Box>
      )}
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
    deleteParty,
    setIsPartyPageActive
  } = useParty();
  
  const { isSignedIn, setIsSignedIn, refreshUserEmail, userEmail } = useContext(AuthContext);
  const { character } = useContext(ActiveCharacterContext);
  
  // Check if the current user is the party creator
  const isPartyCreator = party && userEmail ? party.createdBy === userEmail : false;
  
  // Set the party page active status for polling
  useEffect(() => {
    setIsPartyPageActive(true);
    
    return () => {
      setIsPartyPageActive(false);
    };
  }, [setIsPartyPageActive]);
  
  // Handle tab change
  const handleTabChange = (event: React.ChangeEvent<{}>, newValue: number) => {
    setTabValue(newValue);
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
  
  return (
    <Box 
      className="subpage-content party-page"
      sx={{ 
        maxWidth: '1200px',
        margin: '0 auto',
        padding: { xs: '8px', sm: '16px', md: '20px' },
        boxSizing: 'border-box',
        width: '100%'
      }}
    >
      {!isSignedIn ? (
        <Box sx={{ textAlign: 'center', my: 4 }}>
          <Typography variant="h5">
            Please sign in to access party features.
          </Typography>
        </Box>
      ) : !character || !character.id ? (
        <Box sx={{ textAlign: 'center', my: 4 }}>
          <Typography variant="h5">
            Please select a character to access party features.
          </Typography>
        </Box>
      ) : isLoadingParty ? (
        <Box 
          sx={{ 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center', 
            justifyContent: 'center', 
            my: 4,
            minHeight: '300px'
          }}
        >
          <CircularProgress />
          <Typography variant="body1" sx={{ mt: 2 }}>
            Loading party data...
          </Typography>
        </Box>
      ) : !party ? (
        <Box sx={{ width: '100%', maxWidth: '800px', mx: 'auto' }}>
          <Typography variant="h5" sx={{ mb: 3, textAlign: 'center' }}>Party System</Typography>
          
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {error && error.includes('Unable to get user email') && (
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
              sx={{ mb: 3 }}
            >
              Authentication issue detected. Try refreshing your authentication or sign out and back in.
              {userEmail ? ` Current email: ${userEmail}` : ' No email detected.'}
              {authRefreshStatus === 'refreshing' && ' Refreshing authentication...'}
              {authRefreshStatus === 'success' && ' Authentication refreshed successfully!'}
              {authRefreshStatus === 'failed' && ' Failed to refresh authentication.'}
            </Alert>
          )}
          
          <Box 
            sx={{ 
              display: 'flex', 
              justifyContent: 'center', 
              gap: 2, 
              mb: 3 
            }}
          >
            <Button 
              variant={!showJoinParty ? "contained" : "outlined"} 
              onClick={() => setShowJoinParty(false)}
              sx={{ minWidth: '120px' }}
            >
              Create Party
            </Button>
            <Button 
              variant={showJoinParty ? "contained" : "outlined"} 
              onClick={() => setShowJoinParty(true)}
              sx={{ minWidth: '120px' }}
            >
              Join Party
            </Button>
          </Box>
          
          <Divider sx={{ my: 3 }} />
          
          <Box sx={{ maxWidth: '600px', mx: 'auto' }}>
            {showJoinParty ? (
              <JoinPartyForm onJoinParty={joinExistingParty} />
            ) : (
              <CreatePartyForm onCreateParty={createNewParty} />
            )}
          </Box>
        </Box>
      ) : (
        <Box sx={{ width: '100%' }}>
          <Paper 
            elevation={0}
            sx={{ 
              p: { xs: 1.5, sm: 3 }, 
              mb: { xs: 2, sm: 3 }, 
              borderRadius: 1,
              backgroundColor: 'background.paper'
            }}
          >
            <Box>
              <Typography 
                variant="h5" 
                component="h1" 
                sx={{ 
                  fontSize: { xs: '1.25rem', sm: '1.5rem' },
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: { xs: 0.5, sm: 1 }
                }}
              >
                {party.name}
                {party.rank && (
                  <Typography 
                    component="span" 
                    variant="subtitle1" 
                    color="primary" 
                    sx={{ 
                      display: 'inline-flex',
                      alignItems: 'center',
                      bgcolor: 'primary.light',
                      color: 'primary.contrastText',
                      px: 1,
                      py: 0.5,
                      borderRadius: 1,
                      ml: 1,
                      fontSize: { xs: '0.75rem', sm: '0.875rem' }
                    }}
                  >
                    Rank {party.rank}
                  </Typography>
                )}
              </Typography>
              {party.description && (
                <Typography 
                  variant="body2" 
                  color="text.secondary"
                  sx={{ mt: 1, maxWidth: '600px', fontSize: { xs: '0.875rem', sm: '1rem' } }}
                >
                  {party.description}
                </Typography>
              )}
            </Box>
          </Paper>
          
          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}
          
          <Paper 
            elevation={1} 
            sx={{ 
              borderRadius: 1,
              overflow: 'hidden'
            }}
          >
            <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
              <Tabs 
                value={tabValue} 
                onChange={handleTabChange} 
                aria-label="party tabs"
                variant="scrollable"
                scrollButtons="auto"
                sx={{
                  backgroundColor: 'background.default',
                  '& .MuiTab-root': {
                    minWidth: { xs: '80px', sm: '100px' },
                    py: { xs: 1, sm: 1.5 },
                    px: { xs: 1, sm: 2 },
                    fontSize: { xs: '0.875rem', sm: '1rem' }
                  }
                }}
              >
                <Tab label="Quests" />
                <Tab label="Loot" />
                <Tab label="Notes" />
                <Tab label="More" />
              </Tabs>
            </Box>
            
            <TabPanel value={tabValue} index={0}>
              <PartyQuests />
            </TabPanel>
            
            <TabPanel value={tabValue} index={1}>
              <PartyLoot />
            </TabPanel>
            
            <TabPanel value={tabValue} index={2}>
              <PartyNotes />
            </TabPanel>
            
            <TabPanel value={tabValue} index={3}>
              <MorePartyOptions 
                party={party}
                isPartyCreator={isPartyCreator}
                onLeaveParty={leaveCurrentParty}
                onDeleteParty={deleteParty}
              />
            </TabPanel>
          </Paper>
        </Box>
      )}
    </Box>
  );
};

export default PartyPage; 