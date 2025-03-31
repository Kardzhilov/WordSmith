import React, { useState, useEffect, useContext } from 'react';
import { Snackbar, Alert, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContextProvider';

// Global error tracking for auth errors
let authErrorOccurred = false;

// Function to trigger auth error notification from anywhere in the app
export const triggerAuthError = () => {
  authErrorOccurred = true;
  // Dispatch a custom event to notify components
  window.dispatchEvent(new Event('authError'));
};

const AuthErrorNotification: React.FC = () => {
  const [open, setOpen] = useState(false);
  const { setIsSignedIn } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    // Function to handle auth errors
    const handleAuthError = () => {
      setOpen(true);
      
      // Auto-dismiss after 10 seconds
      const timer = setTimeout(() => {
        setOpen(false);
      }, 10000);
      
      return () => clearTimeout(timer);
    };

    // Check initial state
    if (authErrorOccurred) {
      setOpen(true);
      authErrorOccurred = false; // Reset the flag
      
      // Auto-dismiss after 10 seconds
      const timer = setTimeout(() => {
        setOpen(false);
      }, 10000);
      
      return () => clearTimeout(timer);
    }

    // Add event listener for auth errors
    window.addEventListener('authError', handleAuthError);

    return () => {
      window.removeEventListener('authError', handleAuthError);
    };
  }, []);

  const handleClose = () => {
    setOpen(false);
  };

  const handleLogin = () => {
    setOpen(false);
    setIsSignedIn(false); // Clear authentication state
    navigate('/login'); // Redirect to login page
  };

  return (
    <Snackbar
      open={open}
      autoHideDuration={10000}
      onClose={handleClose}
      anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      sx={{ top: { xs: 70, sm: 80 } }} // Adjust top position based on screen size
    >
      <Alert 
        severity="error" 
        variant="filled"
        action={
          <Button 
            color="inherit" 
            size="small" 
            onClick={handleLogin}
          >
            Login
          </Button>
        }
        onClose={handleClose}
      >
        Your session has expired. Please log in again.
      </Alert>
    </Snackbar>
  );
};

export default AuthErrorNotification; 