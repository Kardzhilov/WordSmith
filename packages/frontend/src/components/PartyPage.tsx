import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { Box, Typography, Button, Tabs, Tab, CircularProgress, Paper, Divider, Alert, TextField } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useParty } from './contexts/PartyContext';
import { useContext } from 'react';
import { AuthContext } from './contexts/AuthContextProvider';
import { NativeAuthContext } from './contexts/NativeAuthContext';
import { ActiveCharacterContext } from './contexts/ActiveCharacter';
import './PartyPage.css';
import PartyQuests from './PartyComponents/PartyQuests';
import PartyLoot from './PartyComponents/PartyLoot';
import PartyNotes from './PartyComponents/PartyNotes';
import CreatePartyForm from './PartyComponents/CreatePartyForm';
import JoinPartyForm from './PartyComponents/JoinPartyForm';
import MorePartyOptions from './PartyComponents/MorePartyOptions';
import LazyLoadFallback from './common/LazyLoadFallback';
import { buildPartyCardProps } from '../utils/partyCardAdapter';
import type { CardOrientation } from './PartyCardComponents/PartyCard';

const PartyCard = lazy(() => import('./PartyCardComponents/PartyCard'));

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
        <Box sx={{ p: 2, overflow: 'auto' }}>
          {children}
        </Box>
      )}
    </div>
  );
}

const PartyPage: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [showJoinParty, setShowJoinParty] = useState(false);
  const [showImportParty, setShowImportParty] = useState(false);
  const [importCode, setImportCode] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [authRefreshStatus, setAuthRefreshStatus] = useState<string | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showCardScreen, setShowCardScreen] = useState(false);

  // Secret 3-tap counter to reveal the card screen
  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const handleSecretTap = useCallback(() => {
    tapCountRef.current += 1;
    clearTimeout(tapTimerRef.current);
    if (tapCountRef.current >= 3) {
      tapCountRef.current = 0;
      setIsFlipped(false);
      setShowCardScreen(true);
    } else {
      tapTimerRef.current = setTimeout(() => { tapCountRef.current = 0; }, 800);
    }
  }, []);
  
  const getScreenOrientation = useCallback((): CardOrientation => {
    return window.innerWidth > window.innerHeight ? 'landscape' : 'portrait';
  }, []);
  const [cardOrientation, setCardOrientation] = useState<CardOrientation>(getScreenOrientation);

  useEffect(() => {
    const handleResize = () => setCardOrientation(getScreenOrientation());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [getScreenOrientation]);
  
  const { 
    party, 
    isLoadingParty, 
    error, 
    createNewParty, 
    joinExistingParty, 
    leaveCurrentParty,
    deleteParty,
    setIsPartyPageActive,
    importPartyFromCode,
  } = useParty();
  
  const { isSignedIn, refreshUserEmail, userEmail, signOut } = useContext(AuthContext);
  const { user: nativeUser } = useContext(NativeAuthContext);
  const { character } = useContext(ActiveCharacterContext);
  
  // Check if the current user is the party creator
  // For native users, party.createdBy stores the createdById UUID
  const isPartyCreator = party
    ? (nativeUser && !isSignedIn ? party.createdBy === nativeUser.id : !!(userEmail && party.createdBy === userEmail))
    : false;

  // Admin and GM members can also manage party settings (update details, rank, quests, loot)
  const currentMemberRole = party?.members.find(m => m.id === character?.id)?.role;
  const canManageParty = isPartyCreator || currentMemberRole === 'admin' || currentMemberRole === 'gm';
  
  // Set the party page active status for polling
  useEffect(() => {
    setIsPartyPageActive(true);
    
    return () => {
      setIsPartyPageActive(false);
    };
  }, [setIsPartyPageActive]);
  
  // Handle tab change
  const handleTabChange = (_: React.SyntheticEvent, newValue: number) => {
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
    } catch (_error) {
      setAuthRefreshStatus('failed');
      setTimeout(() => setAuthRefreshStatus(null), 5000);
    }
  };

  // Handle complete sign out and sign in again
  const handleSignOutAndSignIn = () => {
    if (window.confirm('This will sign you out completely. You will need to sign in again. Continue?')) {
      signOut();
      // Redirect to login page
      window.location.href = '/login';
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
      {!isSignedIn && !nativeUser ? (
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
      ) : party ? (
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
                  gap: { xs: 0.5, sm: 1 },
                  userSelect: 'none',
                }}
              >
                <Box
                  component="span"
                  onClick={handleSecretTap}
                  sx={{ cursor: 'default' }}
                >
                  {party.name}
                </Box>
                {party.rank && (
                  <Typography 
                    component="span" 
                    variant="subtitle1" 
                    color="primary" 
                    onClick={handleSecretTap}
                    sx={{ 
                      display: 'inline-flex',
                      alignItems: 'center',
                      bgcolor: 'primary.light',
                      color: 'primary.contrastText',
                      px: 1,
                      py: 0.5,
                      borderRadius: 1,
                      ml: 1,
                      fontSize: { xs: '0.75rem', sm: '0.875rem' },
                      cursor: 'default',
                      userSelect: 'none',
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
                variant="fullWidth"
                sx={{
                  backgroundColor: 'background.default',
                  '& .MuiTab-root': {
                    minWidth: { xs: '60px', sm: '80px' },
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
                canManageParty={canManageParty}
                onLeaveParty={leaveCurrentParty}
                onDeleteParty={deleteParty}
              />
            </TabPanel>
          </Paper>

          {/* Full-screen card overlay (secret 3-tap reveal) */}
          {showCardScreen && (
            <Box
              sx={{
                position: 'fixed',
                inset: 0,
                zIndex: 1300,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#0e0e12',
              }}
            >
              <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
                <Suspense fallback={<LazyLoadFallback />}>
                  <PartyCard
                    {...buildPartyCardProps(party, character)}
                    orientation={cardOrientation}
                    isFlipped={isFlipped}
                    onFlip={() => setIsFlipped(f => !f)}
                  />
                </Suspense>
              </Box>
              <Box sx={{ pb: 3, pt: 1 }}>
                <Button
                  variant="outlined"
                  startIcon={<ArrowBackIcon />}
                  onClick={() => setShowCardScreen(false)}
                  sx={{
                    color: '#fff',
                    borderColor: 'rgba(255,255,255,0.3)',
                    '&:hover': { borderColor: 'rgba(255,255,255,0.6)' },
                  }}
                >
                  Back
                </Button>
              </Box>
            </Box>
          )}
        </Box>
      ) : (
        // Character has no party, show create/join options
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
              mb: 3,
              flexWrap: 'wrap',
            }}
          >
            <Button 
              variant={!showJoinParty && !showImportParty ? "contained" : "outlined"} 
              onClick={() => { setShowJoinParty(false); setShowImportParty(false); }}
              sx={{ minWidth: '120px' }}
            >
              Create Party
            </Button>
            <Button 
              variant={showJoinParty ? "contained" : "outlined"} 
              onClick={() => { setShowJoinParty(true); setShowImportParty(false); }}
              sx={{ minWidth: '120px' }}
            >
              Join Party
            </Button>
            {/* Import from Google is only shown to native (password) users */}
            {nativeUser && !isSignedIn && (
              <Button
                variant={showImportParty ? "contained" : "outlined"}
                onClick={() => { setShowImportParty(true); setShowJoinParty(false); }}
                sx={{ minWidth: '120px' }}
              >
                Import from Google
              </Button>
            )}
          </Box>
          
          <Divider sx={{ my: 3 }} />
          
          <Box sx={{ maxWidth: '600px', mx: 'auto' }}>
            {showImportParty ? (
              <Box component="form" onSubmit={async (e) => {
                e.preventDefault();
                setImportError(null);
                setIsImporting(true);
                try {
                  await importPartyFromCode(importCode.trim());
                  setImportCode('');
                } catch (err) {
                  setImportError(err instanceof Error ? err.message : 'Failed to import party.');
                } finally {
                  setIsImporting(false);
                }
              }}>
                <Typography variant="h6" sx={{ mb: 1 }}>Import Party from Google Account</Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                  Ask the Google-account party creator to go to their party's <strong>More Options</strong> tab and click <strong>Copy Export Code</strong>. Paste it here.
                </Typography>
                {importError && <Alert severity="error" sx={{ mb: 2 }}>{importError}</Alert>}
                <TextField
                  label="Export Code"
                  value={importCode}
                  onChange={(e) => setImportCode(e.target.value)}
                  fullWidth
                  required
                  multiline
                  rows={3}
                  disabled={isImporting}
                  placeholder="Paste the export code here…"
                  sx={{ mb: 2 }}
                />
                <Button
                  type="submit"
                  variant="contained"
                  disabled={isImporting || !importCode.trim()}
                >
                  {isImporting ? 'Importing…' : 'Import Party'}
                </Button>
              </Box>
            ) : showJoinParty ? (
              <JoinPartyForm onJoinParty={joinExistingParty} />
            ) : (
              <CreatePartyForm onCreateParty={createNewParty} />
            )}
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default PartyPage; 