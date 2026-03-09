import { useContext, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, AppBar, Toolbar, Typography, Box, IconButton, MenuItem, useTheme, useMediaQuery } from '@mui/material';
import FullscreenIcon from '@mui/icons-material/Fullscreen';
import FullscreenExitIcon from '@mui/icons-material/FullscreenExit';
import { AuthContext } from '../contexts/AuthContextProvider';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import CharacterFileSelector from '../CharacterComponents/CharacterFileSelector';
import UserPreferencesModal from '../UserPreferencesModal';
import DebugModal from './DebugModal';
import styles from './NavBar.module.css';

const NavBar = () => {
  const { isSignedIn, signOut } = useContext(AuthContext);
  const [isOpen, setIsOpen] = useState(false);
  const [openLoadModal, setOpenLoadModal] = useState(false); 
  const [openPreferencesModal, setOpenPreferencesModal] = useState(false);
  const [openDebugModal, setOpenDebugModal] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const { setCharacterToDefault, setIsCreatingNewCharacter } = useContext(ActiveCharacterContext);
  const location = useLocation();
  const nav = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navbarRef = useRef<HTMLDivElement>(null);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const handleNewCharacter = () => {
    console.log("Creating new character - resetting to default");
    setIsCreatingNewCharacter(true);
    setCharacterToDefault();
    setIsOpen(false);
    nav('/characters');
  }

  const openDebugPanel = () => {
    setIsOpen(false);
    setOpenDebugModal(true);
  }

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch((err) => {
        console.error('Error attempting to enable fullscreen:', err);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      }).catch((err) => {
        console.error('Error attempting to exit fullscreen:', err);
      });
    }
  };

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);
  
  const handleSignoutClickCallback = () => {
    setIsOpen(false);
    signOut();
    // Redirect to home page after sign out
    nav('/');
  };

  const openLoadCharacterModal = () => {
    setIsOpen(false);
    setOpenLoadModal(true);
  }

  const openUserPreferences = () => {
    setIsOpen(false);
    setOpenPreferencesModal(true);
  }

  const handleClickOutside = (event: MouseEvent) => {
    if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setIsOpen(false);
      };
      document.addEventListener('keydown', handleEscape);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        document.removeEventListener('keydown', handleEscape);
      };
    } else {
      document.removeEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  return (
    <AppBar className={styles.navbar} ref={navbarRef}>
      <Toolbar component="nav" aria-label="Main navigation" sx={{ px: isMobile ? 1 : 2 }}>
        <Typography variant="h6" sx={{ color: 'var(--ws-navbar-text) !important' }}>
          <Link to="/" className={styles.brand}>WordSmith</Link>
        </Typography>
        <Box sx={{ flexGrow: 1 }} />
        {/* Show Game Master button only on desktop */}
        {!isMobile && (
          <Button 
            component={Link} 
            to="/game-master" 
            className={`${styles.navButton} ${location.pathname === '/game-master' ? styles.active : ''}`}
            disableRipple
            sx={{ marginLeft: 2 }}
          >
            Game Master
          </Button>
        )}
        {/* Show fullscreen toggle only on mobile */}
        {isMobile && (
          <IconButton 
            onClick={toggleFullscreen}
            className={styles.fullscreenButton}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {isFullscreen ? <FullscreenExitIcon aria-hidden="true" /> : <FullscreenIcon aria-hidden="true" />}
          </IconButton>
        )}
        <Button 
          component={Link} 
          to="/rules" 
          className={`${styles.navButton} ${location.pathname === '/rules' ? styles.active : ''}`}
          disableRipple
          sx={{ mx: isMobile ? 0.25 : 1 }}
        >
          Rules
        </Button>
        <Button 
          component={Link} 
          to="/characters" 
          className={`${styles.navButton} ${location.pathname === '/characters' ? styles.active : ''}`}
          disableRipple
          sx={{ mx: isMobile ? 0.25 : 1 }}
        >
          Characters
        </Button>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: isMobile ? '2px' : '8px' }}>
          <IconButton 
            onClick={toggleMenu}
            className={styles.menuButton}
            aria-label="Navigation menu"
            aria-expanded={isOpen}
            aria-haspopup="true"
          >
            <span className={styles.menuIcon} aria-hidden="true">☰</span>
          </IconButton>
        </Box>
      </Toolbar>
      {isOpen && (
        <Box 
          ref={dropdownRef}
          className={styles.dropdown}
          role="menu"
          aria-label="Site menu"
          tabIndex={0}
          onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Escape') setIsOpen(false); }}
        >
          {isSignedIn ? (
            <>
              <MenuItem onClick={handleNewCharacter}>New Character</MenuItem>
              <MenuItem onClick={openLoadCharacterModal}>Load Character</MenuItem>
              {/* Show Game Master option in mobile dropdown */}
              {isMobile && (
                <MenuItem component={Link} to="/game-master" onClick={() => setIsOpen(false)}>
                  Game Master
                </MenuItem>
              )}
              <MenuItem onClick={openUserPreferences}>User Preferences</MenuItem>
              <MenuItem onClick={handleSignoutClickCallback}>Logout</MenuItem>
              {/* Only show Debug & Test options in development (localhost) */}
              {window.location.hostname === 'localhost' && (
                <>
                  <MenuItem onClick={openDebugPanel}>Debug</MenuItem>
                  <MenuItem component={Link} to="/test" onClick={() => setIsOpen(false)}>Test Page</MenuItem>
                </>
              )}
            </>
          ) : (
            <MenuItem component={Link} to="/login">Login</MenuItem>
          )}
        </Box>
      )}
      <CharacterFileSelector open={openLoadModal} setOpen={setOpenLoadModal} />
      <UserPreferencesModal open={openPreferencesModal} setOpen={setOpenPreferencesModal} />
      <DebugModal open={openDebugModal} setOpen={setOpenDebugModal} />
    </AppBar>
  );
};

export default NavBar;