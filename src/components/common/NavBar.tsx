import { useContext, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, AppBar, Toolbar, Typography, Box, IconButton, MenuItem } from '@mui/material';
import { AuthContext } from '../contexts/AuthContextProvider';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import CharacterFileSelector from '../CharacterComponents/CharacterFileSelector';
import UserPreferencesModal from '../UserPreferencesModal';
import styles from './NavBar.module.css';

const NavBar = () => {
  const { isSignedIn, signOut } = useContext(AuthContext);
  const [isOpen, setIsOpen] = useState(false);
  const [openLoadModal, setOpenLoadModal] = useState(false); 
  const [openPreferencesModal, setOpenPreferencesModal] = useState(false);
  const { setCharacterToDefault, setIsCreatingNewCharacter } = useContext(ActiveCharacterContext);
  const location = useLocation();
  const nav = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navbarRef = useRef<HTMLDivElement>(null);

  const handleNewCharacter = () => {
    console.log("Creating new character - resetting to default");
    setIsCreatingNewCharacter(true);
    setCharacterToDefault();
    nav('/characters');
  }

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };
  
  const handleSignoutClickCallback = () => {
    signOut();
    // Redirect to home page after sign out
    nav('/');
  };

  const openLoadCharacterModal = () => {
    setOpenLoadModal(true);
  }

  const openUserPreferences = () => {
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
    } else {
      document.removeEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  return (
    <AppBar className={styles.navbar} ref={navbarRef}>
      <Toolbar>
        <Typography variant="h6" sx={{ color: 'white !important' }}>
          <Link to="/" className={styles.brand}>WordSmith</Link>
        </Typography>
        <Box sx={{ flexGrow: 1 }} />
        <Button 
          component={Link} 
          to="/game-master" 
          className={`${styles.navButton} ${location.pathname === '/game-master' ? styles.active : ''}`}
          disableRipple
          sx={{ marginLeft: 2 }}
        >
          Game Master
        </Button>
        <Button 
          component={Link} 
          to="/rules" 
          className={`${styles.navButton} ${location.pathname === '/rules' ? styles.active : ''}`}
          disableRipple
        >
          Rules
        </Button>
        <Button 
          component={Link} 
          to="/characters" 
          className={`${styles.navButton} ${location.pathname === '/characters' ? styles.active : ''}`}
          disableRipple
        >
          Characters
        </Button>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: '8px' }}>
          <IconButton 
            edge="end" 
            onClick={toggleMenu}
            className={styles.menuButton}
          >
            <span className={styles.menuIcon}>☰</span>
          </IconButton>
        </Box>
      </Toolbar>
      {isOpen && (
        <Box 
          ref={dropdownRef}
          className={styles.dropdown}
        >
          {isSignedIn ? (
            <>
              <MenuItem onClick={handleNewCharacter}>New Character</MenuItem>
              <MenuItem onClick={openLoadCharacterModal}>Load Character</MenuItem>
              <MenuItem onClick={openUserPreferences}>User Preferences</MenuItem>
              <MenuItem onClick={handleSignoutClickCallback}>Logout</MenuItem>
            </>
          ) : (
            <MenuItem component={Link} to="/login">Login</MenuItem>
          )}
        </Box>
      )}
      <CharacterFileSelector open={openLoadModal} setOpen={setOpenLoadModal} />
      <UserPreferencesModal open={openPreferencesModal} setOpen={setOpenPreferencesModal} />
    </AppBar>
  );
};

export default NavBar;