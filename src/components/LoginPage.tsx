import { useNavigate } from 'react-router-dom';
import AuthType from '../types/authType';
import { loadApis } from '../logic/utils/gapiUtils';
import { useContext, useEffect, useState } from 'react';
import { AuthContext } from './contexts/AuthContextProvider';
import { Box, Typography, Tooltip } from '@mui/material';
import LoadingScreen from './common/LoadingScreen';

// Import the styles for the buttons
import './styles/GoogleButton.css';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const API_KEY = import.meta.env.VITE_GOOGLE_API_KEY;
const SCOPES = import.meta.env.VITE_GOOGLE_SCOPES;
const DISCOVERY_DOC = import.meta.env.VITE_GOOGLE_DISCOVERY_DOCS;

const LoginPage = () => {
  const { isSignedIn, setIsSignedIn } = useContext(AuthContext);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const navigate = useNavigate();
  
  useEffect(() => {
    if(isSignedIn) {
      setIsRedirecting(true);
      // Short delay to show the loading screen before redirect
      const redirectTimer = setTimeout(() => {
        navigate("/characters");
      }, 800);
      
      return () => clearTimeout(redirectTimer);
    }
  }, [isSignedIn, navigate]);

  // Check for authentication cancellation
  useEffect(() => {
    if (isRedirecting && !isSignedIn) {
      // If we're in loading state but not authenticated after a timeout,
      // assume the login was cancelled
      const cancelTimeout = setTimeout(() => {
        setIsRedirecting(false);
      }, 20000); // 20 second timeout
      
      return () => clearTimeout(cancelTimeout);
    }
  }, [isRedirecting, isSignedIn]);

  const handleLogin = async (authType: AuthType) => {
    if(authType === 'google') {
      try {
        setIsRedirecting(true);
        // Wait for both APIs to load
        await Promise.all([
          new Promise<void>((resolve) => {
            if (window.gapi) resolve();
            else {
              const checkGapi = setInterval(() => {
                if (window.gapi) {
                  clearInterval(checkGapi);
                  resolve();
                }
              }, 100);
            }
          }),
          new Promise<void>((resolve) => {
            if (window.google) resolve();
            else {
              const checkGoogle = setInterval(() => {
                if (window.google) {
                  clearInterval(checkGoogle);
                  resolve();
                }
              }, 100);
            }
          })
        ]);
        
        // Now we can safely call loadApis
        loginGoogle();
      } catch (error) {
        console.error('Error initializing Google APIs:', error);
        setIsRedirecting(false);
      }
    } else {
      console.log("not yet implemented");
    }
  };

  const loginGoogle = () => {
    loadApis(API_KEY, DISCOVERY_DOC, CLIENT_ID, SCOPES, setIsSignedIn, () => {
      // This callback is called if auth is cancelled or fails
      setIsRedirecting(false);
    });
  }

  // Show loading screen if redirecting
  if (isRedirecting) {
    return <LoadingScreen message="Logging in..." />;
  }

  // Otherwise show login UI
  return (
    <Box 
      sx={{ 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        gap: 2,
        minHeight: '100vh',
        justifyContent: 'center'
      }}
    >
      <Typography variant="h4" gutterBottom>
        Select Login Option
      </Typography>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '300px' }}>
        {/* Google sign-in button following official branding guidelines */}
        <button 
          type="button" 
          className="gsi-material-button"
          onClick={() => handleLogin('google')}
        >
          <div className="gsi-material-button-state"></div>
          <div className="gsi-material-button-content-wrapper">
            <div className="gsi-material-button-icon">
              <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                <path d="M1 1h22v22H1z" fill="none" />
              </svg>
            </div>
            <span className="gsi-material-button-contents">Sign in with Google</span>
          </div>
        </button>

        <Tooltip title="Not implemented yet">
          <span>
            <button 
              type="button" 
              className="gsi-material-button microsoft-button"
              disabled
            >
              <div className="gsi-material-button-state"></div>
              <div className="gsi-material-button-content-wrapper">
                <div className="gsi-material-button-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 21 21">
                    <rect x="1" y="1" width="9" height="9" fill="#f25022" />
                    <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
                    <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
                    <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
                  </svg>
                </div>
                <span className="gsi-material-button-contents">Sign in with Microsoft</span>
              </div>
            </button>
          </span>
        </Tooltip>
      </Box>
    </Box>
  );
};

export default LoginPage;