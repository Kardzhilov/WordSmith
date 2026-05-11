import React, { useState, useEffect, useContext } from 'react';
import { Snackbar, Alert, Button, Dialog, DialogTitle, DialogContent, DialogActions, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContextProvider';

// Global error tracking for auth errors
let authErrorOccurred = false;
let authErrorMessage = 'Your session has expired. Please log in again.';
let authErrorNeedsInteraction = false;

// Declare global variable for refresh handler
declare global {
  interface Window {
    refreshTokenHandler?: (() => void) | null;
  }
}
// Initialize it
window.refreshTokenHandler = null;

// Function to trigger auth error notification from anywhere in the app
// eslint-disable-next-line react-refresh/only-export-components
export const triggerAuthError = (message?: string, needsInteraction: boolean = false) => {
  authErrorOccurred = true;
  if (message) {
    authErrorMessage = message;
  }
  authErrorNeedsInteraction = needsInteraction;
  // Dispatch a custom event to notify components
  window.dispatchEvent(new Event('authError'));
};

// Set the refresh handler that will be called when user clicks refresh
// eslint-disable-next-line react-refresh/only-export-components
export const setGlobalRefreshHandler = (handler: () => void) => {
  window.refreshTokenHandler = handler;
};

const AuthErrorNotification: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState(authErrorMessage);
  const [needsInteraction, setNeedsInteraction] = useState(false);
  const [showRefreshDialog, setShowRefreshDialog] = useState(false);
  const { setIsSignedIn } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    // Function to handle auth errors
    const handleAuthError = () => {
      setMessage(authErrorMessage);
      setNeedsInteraction(authErrorNeedsInteraction);
      
      if (authErrorNeedsInteraction) {
        setShowRefreshDialog(true);
      } else {
        setOpen(true);
      }
      
      // Auto-dismiss snackbar after 10 seconds (not the dialog)
      if (!authErrorNeedsInteraction) {
        const timer = setTimeout(() => {
          setOpen(false);
        }, 10000);
        
        return () => clearTimeout(timer);
      }
    };

    // Check initial state
    if (authErrorOccurred) {
      setMessage(authErrorMessage);
      setNeedsInteraction(authErrorNeedsInteraction);
      
      if (authErrorNeedsInteraction) {
        setShowRefreshDialog(true);
      } else {
        setOpen(true);
      }
      
      authErrorOccurred = false; // Reset the flag
      
      // Auto-dismiss snackbar after 10 seconds (not the dialog)
      if (!authErrorNeedsInteraction) {
        const timer = setTimeout(() => {
          setOpen(false);
        }, 10000);
        
        return () => clearTimeout(timer);
      }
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
    setShowRefreshDialog(false);
    
    // Use global refresh handler if available
    if (needsInteraction && window.refreshTokenHandler) {
      window.refreshTokenHandler();
    } else {
      setIsSignedIn(false); // Clear authentication state
      navigate('/login'); // Redirect to login page
    }
  };
  
  const handleRefreshDialogClose = () => {
    setShowRefreshDialog(false);
  };

  return (
    <>
      {/* Regular Snackbar for non-interaction errors */}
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
          {message}
        </Alert>
      </Snackbar>
      
      {/* Modal dialog for interaction-required errors */}
      <Dialog 
        open={showRefreshDialog} 
        onClose={handleRefreshDialogClose}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          Session Expired
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ mb: 2 }}>
            {message || "Your session has expired due to inactivity."}
          </Typography>
          <Typography sx={{ mb: 2 }}>
            Click the button below to continue without losing your current work. You'll briefly see Google's sign-in screen.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleRefreshDialogClose} color="inherit">
            Dismiss
          </Button>
          <Button 
            onClick={handleLogin} 
            variant="contained" 
            color="primary" 
            autoFocus
          >
            Refresh Session
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default AuthErrorNotification; 