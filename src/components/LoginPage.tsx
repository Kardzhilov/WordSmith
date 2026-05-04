import { useNavigate, useLocation } from 'react-router-dom';
import AuthType from '../types/authType';
import { useContext, useEffect, useState } from 'react';
import { AuthContext } from './contexts/AuthContextProvider';
import { Box, Typography, Paper } from '@mui/material';
import LoadingScreen from './common/LoadingScreen';
import InfoIcon from '@mui/icons-material/Info';
import CookieConsent from './common/CookieConsent';
import { hasAcceptedCookies } from '../utils/cookieUtils';
import { ConnectivityContext } from '../contexts/ConnectivityContext';
import {
  generatePkceCodes,
  generateState,
  storePkceData,
  buildAuthorizationUrl
} from '../logic/utils/pkceUtils';

// Import the styles for the buttons
import './styles/GoogleButton.css';
import logger from '../utils/logger';

// Interface for the location state
interface LocationState {
  from?: {
    pathname: string;
  };
}

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
// Using 'drive' scope instead of 'drive.file' to access existing folders
const SCOPES = 'https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile';

const LoginPage = () => {
  const { isSignedIn } = useContext(AuthContext);
  const { isOnline } = useContext(ConnectivityContext);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [cookiesAccepted, setCookiesAccepted] = useState(hasAcceptedCookies());
  const navigate = useNavigate();
  const location = useLocation();
  
  useEffect(() => {
    if(isSignedIn) {
      setIsRedirecting(true);
      // Short delay to show the loading screen before redirect
      const redirectTimer = setTimeout(() => {
        // Get the intended destination from navigation state first, then sessionStorage, default to home page
        const state = location.state as LocationState;
        let from = state?.from?.pathname;
        
        // If no state, check sessionStorage for preserved destination
        if (!from) {
          const storedPath = sessionStorage.getItem('loginRedirectPath');
          if (storedPath) {
            from = storedPath;
            sessionStorage.removeItem('loginRedirectPath');
          }
        }
        
        // Default to home page if no destination found
        const destination = from || "/";
        logger.debug("Redirecting after login to:", destination);
        navigate(destination, { replace: true });
      }, 800);
      
      return () => clearTimeout(redirectTimer);
    }
  }, [isSignedIn, navigate, location.state]);

  // Check cookie consent on initial load
  useEffect(() => {
    setCookiesAccepted(hasAcceptedCookies());
  }, []);

  // No longer needed - OAuth callback handled by /oauth2callback route

  const handleLogin = async (authType: AuthType) => {
    // Don't proceed if cookies aren't accepted
    if (!cookiesAccepted) {
      logger.debug("[Login] Cannot login without cookie consent");
      return;
    }

    if(authType === 'google') {
      try {
        setIsRedirecting(true);
        
        logger.debug('[Login] Starting PKCE OAuth flow...');
        
        // Generate PKCE codes
        const { code_verifier, code_challenge } = await generatePkceCodes();
        
        // Generate state for CSRF protection
        const state = generateState();
        
        // Store PKCE data in session storage (temporary)
        storePkceData(code_verifier, state);
        
        // Build authorization URL — use current origin for localhost so any
        // port works (dev 5173, preview 4173, etc.); use env var for production
        const redirectUri = window.location.hostname === 'localhost'
                           ? `${window.location.origin}/oauth2callback`
                           : (import.meta.env.VITE_OAUTH_REDIRECT_URI || `${window.location.origin}/oauth2callback`);
        
        const authUrl = buildAuthorizationUrl(
          CLIENT_ID,
          redirectUri,
          SCOPES,
          code_challenge,
          state
        );
        
        logger.debug('[Login] Redirecting to Google OAuth...', { redirectUri });
        
        // Redirect to Google OAuth consent screen
        window.location.href = authUrl;
      } catch (error) {
        logger.error('[Login] Error initiating OAuth flow:', error);
        setIsRedirecting(false);
      }
    } else {
      logger.debug("[Login] Auth type not yet implemented:", authType);
    }
  };

  const handleCookieAccept = () => {
    setCookiesAccepted(true);
  };

  const handleCookieDecline = () => {
    setCookiesAccepted(false);
  };

  // Show loading screen if redirecting
  if (isRedirecting) {
    return <LoadingScreen message="Logging in..." />;
  }

  return (
    <Box sx={{ 
      width: '100%', 
      minHeight: '100vh',
      display: 'flex', 
      flexDirection: 'column',
      alignItems: 'center', 
      justifyContent: 'center',
      paddingTop: { xs: '80px', sm: '100px' }, // Added padding to avoid navbar overlap
      paddingBottom: '40px'
    }}>
      <Box sx={{ 
        width: '100%', 
        maxWidth: '400px', 
        margin: '0 auto', 
        display: 'flex', 
        flexDirection: 'column',
        alignItems: 'center', 
        justifyContent: 'center',
        textAlign: 'center',
        padding: '40px 20px',
        gap: 2
      }}>
        <Typography variant="h4" gutterBottom>
          Welcome to WordSmith
        </Typography>
        <Typography variant="body1" sx={{ mb: 4 }}>
          Sign in to start writing your adventure
        </Typography>
        
        {/* Data Storage Disclaimer */}
        <Paper 
          elevation={0} 
          sx={{ 
            width: '100%', 
            p: 2, 
            mb: 3, 
            backgroundColor: 'rgba(25, 118, 210, 0.08)', 
            border: '1px solid rgba(25, 118, 210, 0.2)',
            borderRadius: 2
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 1 }}>
            <InfoIcon color="primary" sx={{ mr: 1, mt: 0.2 }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 'medium', textAlign: 'left' }}>
              Data Storage Information
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ textAlign: 'left' }}>
            By signing in, you authorize WordSmith to create a folder named "WordSmith" in your <strong>Google Drive</strong>. 
            All your character data will be stored in this folder and remains under your control.<br />
            WordSmith does not store any of your data on our servers.
          </Typography>
        </Paper>
        
        <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 2, maxWidth: '300px' }}>
          <button 
            type="button" 
            className={`gsi-material-button ${!cookiesAccepted || !isOnline ? 'disabled' : ''}`}
            onClick={() => handleLogin('google')}
            disabled={!cookiesAccepted || !isOnline}
            style={{ opacity: cookiesAccepted && isOnline ? 1 : 0.6 }}
          >
            <div className="gsi-material-button-state"></div>
            <div className="gsi-material-button-content-wrapper">
              <div className="gsi-material-button-icon" aria-hidden="true">
                <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                  <path fill="none" d="M0 0h48v48H0z"/>
                </svg>
              </div>
              <span className="gsi-material-button-contents">
                {!isOnline ? 'Sign in requires internet' : cookiesAccepted ? 'Sign in with Google' : 'Accept cookies to sign in'}
              </span>
            </div>
          </button>

          {/* <Tooltip title="Not implemented yet">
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
          </Tooltip> */}
        </Box>
      </Box>

      {/* Cookie consent dialog */}
      <CookieConsent 
        onAccept={handleCookieAccept} 
        onDecline={handleCookieDecline} 
      />
    </Box>
  );
};

export default LoginPage;