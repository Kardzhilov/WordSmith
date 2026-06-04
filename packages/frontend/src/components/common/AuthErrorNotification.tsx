import React, { useState, useEffect, useContext } from 'react';
import { Snackbar, Alert, Button, Dialog, DialogTitle, DialogContent, DialogActions, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { NativeAuthContext } from '../contexts/NativeAuthContext';

let authErrorOccurred = false;
let authErrorMessage = 'Your session has expired. Please log in again.';
let authErrorNeedsInteraction = false;

declare global {
  interface Window {
    refreshTokenHandler?: (() => void) | null;
  }
}
window.refreshTokenHandler = null;

// eslint-disable-next-line react-refresh/only-export-components
export const triggerAuthError = (message?: string, needsInteraction: boolean = false) => {
  authErrorOccurred = true;
  if (message) {
    authErrorMessage = message;
  }
  authErrorNeedsInteraction = needsInteraction;
  window.dispatchEvent(new Event('authError'));
};

// eslint-disable-next-line react-refresh/only-export-components
export const setGlobalRefreshHandler = (handler: () => void) => {
  window.refreshTokenHandler = handler;
};

const AuthErrorNotification: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState(authErrorMessage);
  const [needsInteraction, setNeedsInteraction] = useState(false);
  const [showRefreshDialog, setShowRefreshDialog] = useState(false);
  const { signOut } = useContext(NativeAuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    const handleAuthError = () => {
      setMessage(authErrorMessage);
      setNeedsInteraction(authErrorNeedsInteraction);

      if (authErrorNeedsInteraction) {
        setShowRefreshDialog(true);
      } else {
        setOpen(true);
      }

      if (!authErrorNeedsInteraction) {
        const timer = setTimeout(() => {
          setOpen(false);
        }, 10000);

        return () => clearTimeout(timer);
      }
    };

    if (authErrorOccurred) {
      setMessage(authErrorMessage);
      setNeedsInteraction(authErrorNeedsInteraction);

      if (authErrorNeedsInteraction) {
        setShowRefreshDialog(true);
      } else {
        setOpen(true);
      }

      authErrorOccurred = false; // Reset the flag

      if (!authErrorNeedsInteraction) {
        const timer = setTimeout(() => {
          setOpen(false);
        }, 10000);

        return () => clearTimeout(timer);
      }
    }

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

    if (needsInteraction && window.refreshTokenHandler) {
      window.refreshTokenHandler();
    } else {
      signOut(); // Clear authentication state
      navigate('/login'); // Redirect to login page
    }
  };

  const handleRefreshDialogClose = () => {
    setShowRefreshDialog(false);
  };

  return (
    <>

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
            Click the button below to sign in again.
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