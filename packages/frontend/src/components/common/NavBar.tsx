import { useContext, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, AppBar, Toolbar, Typography, Box, IconButton, MenuItem, Menu, useTheme, useMediaQuery } from '@mui/material';
import FullscreenIcon from '@mui/icons-material/Fullscreen';
import FullscreenExitIcon from '@mui/icons-material/FullscreenExit';
import MenuIcon from '@mui/icons-material/Menu';
import { AuthContext } from '../contexts/AuthContextProvider';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import { ConnectivityContext } from '../../contexts/ConnectivityContext';
import ManageCharactersModal from '../CharacterComponents/ManageCharactersModal';
import UserPreferencesModal from '../UserPreferencesModal';
import DebugModal from './DebugModal';
import styles from './NavBar.module.css';
import logger from '../../utils/logger';

const isDevHost = () => {
  const h = window.location.hostname;
  return h === 'localhost' || h === '127.0.0.1' || h.startsWith('192.168.') || h.startsWith('10.') || h.startsWith('172.');
};

const NavBar = () => {
  const { isSignedIn, signOut } = useContext(AuthContext);
  const { user: nativeUser, signOut: nativeSignOut } = useContext(NativeAuthContext);
  const anySignedIn = isSignedIn || !!nativeUser;
  const [isOpen, setIsOpen] = useState(false);
  const [openLoadModal, setOpenLoadModal] = useState(false); 
  const [openPreferencesModal, setOpenPreferencesModal] = useState(false);
  const [openDebugModal, setOpenDebugModal] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const { isOnline } = useContext(ConnectivityContext);
  const location = useLocation();
  const nav = useNavigate();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const navbarRef = useRef<HTMLDivElement>(null);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  // Detect iOS PWA standalone mode and fullscreen API support
  const isStandalonePwa = window.matchMedia('(display-mode: standalone)').matches
    || ('standalone' in navigator && (navigator as unknown as { standalone: boolean }).standalone);
  const hasFullscreenApi = typeof document.documentElement.requestFullscreen === 'function'
    || typeof (document.documentElement as HTMLElement & { webkitRequestFullscreen?: unknown }).webkitRequestFullscreen === 'function';

  const openDebugPanel = () => {
    handleMenuClose();
    setOpenDebugModal(true);
  }

  const toggleMenu = (event: React.MouseEvent<HTMLElement>) => {
    if (isOpen) {
      setIsOpen(false);
      setAnchorEl(null);
    } else {
      setIsOpen(true);
      setAnchorEl(event.currentTarget);
    }
  };

  const toggleFullscreen = () => {
    // Use vendor-prefixed API for webkit (iOS Safari doesn't support standard Fullscreen API)
    const docEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void>;
    };

    const isCurrentlyFullscreen = !!(document.fullscreenElement ?? doc.webkitFullscreenElement);

    if (!isCurrentlyFullscreen) {
      const enterFs = docEl.requestFullscreen?.bind(docEl) ?? docEl.webkitRequestFullscreen?.bind(docEl);
      if (enterFs) {
        enterFs().then(() => setIsFullscreen(true)).catch((err: unknown) => {
          logger.error('Error attempting to enable fullscreen:', err);
        });
      }
    } else {
      const exitFs = document.exitFullscreen?.bind(document) ?? doc.webkitExitFullscreen?.bind(doc);
      if (exitFs) {
        exitFs().then(() => setIsFullscreen(false)).catch((err: unknown) => {
          logger.error('Error attempting to exit fullscreen:', err);
        });
      }
    }
  };

  // Listen for fullscreen changes (standard + webkit)
  useEffect(() => {
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    const handleFullscreenChange = () => {
      setIsFullscreen(!!(document.fullscreenElement ?? doc.webkitFullscreenElement));
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);
  
  const handleSignoutClickCallback = () => {
    handleMenuClose();
    if (nativeUser && !isSignedIn) {
      nativeSignOut();
    } else {
      signOut();
    }
    nav('/');
  };

  const openManageCharactersModal = () => {
    handleMenuClose();
    setOpenLoadModal(true);
  }

  const openUserPreferences = () => {
    handleMenuClose();
    setOpenPreferencesModal(true);
  }

  const handleMenuClose = () => {
    setIsOpen(false);
    setAnchorEl(null);
  };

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
            disabled={!isOnline}
            sx={{ marginLeft: 2 }}
          >
            Game Master
          </Button>
        )}
        {/* Show fullscreen toggle only on mobile when API is available */}
        {isMobile && !isStandalonePwa && hasFullscreenApi && (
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
            <MenuIcon className={styles.menuIcon} />
          </IconButton>
        </Box>
      </Toolbar>
      <Menu
        anchorEl={anchorEl}
        open={isOpen}
        onClose={handleMenuClose}
        aria-label="Site menu"
        slotProps={{
          paper: {
            className: styles.dropdown,
          },
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {anySignedIn ? [
          // Manage Characters — all signed-in users (Google online or native)
          ...((isSignedIn && isOnline) || !!nativeUser ? [
            <MenuItem key="manage" onClick={openManageCharactersModal}>Manage Characters</MenuItem>,
          ] : []),
          // Game Master on mobile — all users
          ...(isMobile ? [
            <MenuItem key="gm" component={Link} to="/game-master" onClick={handleMenuClose} disabled={!isOnline}>
              Game Master{!isOnline ? ' (online only)' : ''}
            </MenuItem>,
          ] : []),
          <MenuItem key="prefs" onClick={openUserPreferences}>User Preferences</MenuItem>,
          // Logout — online only for Google (token revocation), always available for native
          ...((isOnline || (nativeUser && !isSignedIn)) ? [
            <MenuItem key="logout" onClick={handleSignoutClickCallback}>Logout</MenuItem>,
          ] : []),
          ...(isDevHost() ? [
            <MenuItem key="debug" onClick={openDebugPanel}>Debug</MenuItem>,
          ] : []),
        ] : [
          <MenuItem key="login" component={Link} to="/login">Login</MenuItem>,
        ]}
        {isDevHost() && (
          <MenuItem key="test" component={Link} to="/test" onClick={handleMenuClose}>Test Page</MenuItem>
        )}
      </Menu>
      <ManageCharactersModal open={openLoadModal} setOpen={setOpenLoadModal} />
      <UserPreferencesModal open={openPreferencesModal} setOpen={setOpenPreferencesModal} />
      <DebugModal open={openDebugModal} setOpen={setOpenDebugModal} />
    </AppBar>
  );
};

export default NavBar;