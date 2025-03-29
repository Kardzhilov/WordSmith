import React, { useContext, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, AppBar, Toolbar, Typography, Box, IconButton, MenuItem } from '@mui/material';
import { AuthContext } from '../contexts/AuthContextProvider';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import CharacterFileSelector from '../CharacterComponents/CharacterFileSelector';
import { handleSignoutClick } from '../../logic/utils/gapiUtils';
import './NavBar.css'; // Import the CSS file

const NavBar = () => {
  const { isSignedIn, setIsSignedIn } = useContext(AuthContext);
  const [isOpen, setIsOpen] = useState(false);
  const [openLoadModal, setOpenLoadModal] = useState(false); 
  const { setCharacterToDefault } = useContext(ActiveCharacterContext);
  const location = useLocation();
  const nav = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const handleNewCharacter = () => {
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

  // const handleClickOutside = (event: MouseEvent) => {
  //   if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
  //     console.log("handleClickOutside", isOpen, dropdownRef.current);
  //     setIsOpen(false);
  //   }
  // };

  // useEffect(() => {
  //   console.log("useEffect isopen", isOpen);
  //   if (isOpen) {
  //     console.log("add event listener");
  //     document.addEventListener('mousedown', handleClickOutside);
  //   } else {
  //     console.log("remove event listener");
  //     document.removeEventListener('mousedown', handleClickOutside);
  //   }

  //   return () => {
  //     document.removeEventListener('mousedown', handleClickOutside);
  //   };
  // }, [isOpen]);

  return (
    <AppBar className="navbar">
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
        <IconButton edge="end" color="inherit" onClick={toggleMenu}>
          ☰
        </IconButton>
      </Toolbar>
      {isOpen && (
        <Box className="navbar-dropdown" ref={dropdownRef}>
        {isSignedIn ? (
          <>
          <MenuItem onClick={handleNewCharacter}>New Character</MenuItem>
          <MenuItem onClick={openLoadCharacterModal}>Load Character</MenuItem>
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
    </AppBar>
  );
};

export default NavBar;