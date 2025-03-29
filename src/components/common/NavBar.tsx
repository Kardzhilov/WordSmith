import React, { useContext, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, AppBar, Toolbar, Typography, Box, IconButton, MenuItem } from '@mui/material';
import { AuthContext } from '../contexts/AuthContextProvider';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import CharacterFileSelector from '../CharacterComponents/CharacterFileSelector';
import UserPreferencesModal from '../UserPreferencesModal';
import { handleSignoutClick } from '../../logic/utils/gapiUtils';
import './NavBar.css'; // Import the CSS file

const NavBar = () => {
  const { isSignedIn, setIsSignedIn } = useContext(AuthContext);
  const [isOpen, setIsOpen] = useState(false);
  const [openLoadModal, setOpenLoadModal] = useState(false); 
  const [openPreferencesModal, setOpenPreferencesModal] = useState(false);
  const { setCharacterToDefault } = useContext(ActiveCharacterContext);
  const location = useLocation();
  const nav = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navbarRef = useRef<HTMLDivElement>(null);

  const handleNewCharacter = () => {
    console.log("Creating new character - resetting to default");
    setCharacterToDefault();
    nav('/characters');
  }

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };
  
  const handleSignoutClickCallback = () => {
    handleSignoutClick(setIsSignedIn);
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
    <AppBar className="navbar" sx={{ zIndex: 9000 }} ref={navbarRef}>
      <Toolbar>
        <Typography variant="h6" className="navbar-brand">
          <Link to="/" style={{ textDecoration: 'none', color: 'inherit' }}>WordSmith</Link>
        </Typography>
        <Box sx={{ flexGrow: 1 }} />
        <Button color="inherit" component={Link} to="/rules" className={location.pathname === '/rules' ? 'active' : ''}>
          Rules
        </Button>
        <Button color="inherit" component={Link} to="/characters" className={location.pathname === '/characters' ? 'active' : ''}>
          Characters
        </Button>
        <Box 
          className="menu-button-container"
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginLeft: '8px'
          }}
        >
          <IconButton 
            edge="end" 
            color="inherit" 
            onClick={toggleMenu}
            className="menu-button"
            sx={{ 
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              padding: 0,
              minWidth: '40px',
              minHeight: '40px'
            }}
          >
            <span style={{ fontSize: '24px', lineHeight: 1 }}>☰</span>
          </IconButton>
        </Box>
      </Toolbar>
      {isOpen && (
        <Box 
          className="navbar-dropdown" 
          ref={dropdownRef}
          sx={{ 
            zIndex: 10000,
            position: 'fixed',
            right: '1rem',
            top: '64px',
            boxShadow: '0 8px 16px rgba(0,0,0,0.1)'
          }}
        >
        {isSignedIn ? (
          <>
          <MenuItem onClick={handleNewCharacter}>New Character</MenuItem>
          <MenuItem onClick={openLoadCharacterModal}>Load Character</MenuItem>
          <MenuItem onClick={openUserPreferences}>User Preferences</MenuItem>
          <MenuItem onClick={handleSignoutClickCallback}>Logout</MenuItem>
          </>
        ) : (
          <MenuItem component={Link} to="/login" className={location.pathname === '/login' ? 'active' : ''}>
          Login
          </MenuItem>
        )}
        </Box>
      )}
      <CharacterFileSelector open={openLoadModal} setOpen={setOpenLoadModal} />
      <UserPreferencesModal open={openPreferencesModal} setOpen={setOpenPreferencesModal} />
    </AppBar>
  );
};

export default NavBar;