import { useNavigate, useLocation } from 'react-router-dom';
import AuthType from '../types/authType';
import { loadApis } from '../logic/utils';
import { useContext, useEffect, useState } from 'react';
import { AuthContext } from './contexts/AuthContextProvider';
import { Box, Typography, Tooltip, Paper } from '@mui/material';
import LoadingScreen from './common/LoadingScreen';
import InfoIcon from '@mui/icons-material/Info';
import CookieConsent from './common/CookieConsent';
import { hasAcceptedCookies } from '../utils/cookieUtils';

// Import the styles for the buttons
import './styles/GoogleButton.css';

// Interface for the location state
interface LocationState {
  from?: {
    pathname: string;
  };
}

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const API_KEY = import.meta.env.VITE_GOOGLE_API_KEY;
const SCOPES = import.meta.env.VITE_GOOGLE_SCOPES;
const DISCOVERY_DOC = import.meta.env.VITE_GOOGLE_DISCOVERY_DOCS;

const LoginPage = () => {
  const { isSignedIn, setIsSignedIn } = useContext(AuthContext);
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
        console.log("Redirecting after login to:", destination);
        navigate(destination, { replace: true });
      }, 800);
      
      return () => clearTimeout(redirectTimer);
    }
  }, [isSignedIn, navigate, location.state]);

  // Check cookie consent on initial load
  useEffect(() => {
    setCookiesAccepted(hasAcceptedCookies());
  }, []);

  // Auto-handle OAuth redirect on page load
  useEffect(() => {
    const checkForOAuthRedirect = async () => {
      // Check if we have OAuth parameters in the URL (access_token or error)
      const hash = window.location.hash.substring(1);
      const params = new URLSearchParams(hash);
      const hasOAuthParams = params.has('access_token') || params.has('error');
      
      console.log("Checking for OAuth redirect:", { 
        hasOAuthParams, 
        cookiesAccepted, 
        isSignedIn, 
        isRedirecting,
        hash: hash.substring(0, 50) + "..." 
      });
      
      if (hasOAuthParams && cookiesAccepted && !isSignedIn && !isRedirecting) {
        console.log("Detected OAuth redirect, processing automatically...");
        setIsRedirecting(true);
        
        try {
          // Wait for Google API to load with longer timeout and more robust checking
          await new Promise<void>((resolve, reject) => {
            let attempts = 0;
            const maxAttempts = 100; // 10 seconds max wait
            
            const checkGapi = () => {
              attempts++;
              console.log(`Checking for gapi availability, attempt ${attempts}`);
              
              if (window.gapi) {
                console.log("Google API is available, proceeding with auth");
                resolve();
              } else if (attempts >= maxAttempts) {
                console.error("Timeout waiting for Google API to load");
                reject(new Error("Google API load timeout"));
              } else {
                setTimeout(checkGapi, 100);
              }
            };
            
            checkGapi();
          });
          
          // Process the OAuth redirect
          console.log("Starting OAuth redirect processing...");
          loadApis(API_KEY, DISCOVERY_DOC, CLIENT_ID, SCOPES, (isSignedIn) => {
            console.log("OAuth redirect processing completed, signed in:", isSignedIn);
            setIsSignedIn(isSignedIn);
            if (!isSignedIn) {
              setIsRedirecting(false);
            }
          }, () => {
            // This callback is called if auth is cancelled or fails
            console.log("OAuth redirect processing failed or cancelled");
            setIsRedirecting(false);
          }, false); // Not silent mode since we're processing a redirect
        } catch (error) {
          console.error('Error processing OAuth redirect:', error);
          setIsRedirecting(false);
        }
      }
    };

    // Add a small delay to ensure the component is fully mounted
    const timer = setTimeout(checkForOAuthRedirect, 100);
    return () => clearTimeout(timer);
  }, [cookiesAccepted, isSignedIn, isRedirecting, setIsSignedIn]);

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
    // Don't proceed if cookies aren't accepted
    if (!cookiesAccepted) {
      console.log("Cannot login without cookie consent");
      return;
    }

    if(authType === 'google') {
      try {
        setIsRedirecting(true);
        
        // Clear any existing tokens before signing in
        if (window.gapi && window.gapi.client) {
          console.log("Clearing existing tokens before login");
          window.gapi.client.setToken(null);
          localStorage.removeItem('token_expiry');
        }
        
        // Wait for Google API to load
        await new Promise<void>((resolve) => {
          if (window.gapi) resolve();
          else {
            const checkGapi = setInterval(() => {
              if (window.gapi) {
                clearInterval(checkGapi);
                resolve();
              }
            }, 100);
          }
        });
        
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
    console.log("Starting Google login with scopes:", SCOPES);
    loadApis(API_KEY, DISCOVERY_DOC, CLIENT_ID, SCOPES, (isSignedIn) => {
      setIsSignedIn(isSignedIn);
      // The user's email will be set by the AuthContext through the userProfileLoaded event
    }, () => {
      // This callback is called if auth is cancelled or fails
      setIsRedirecting(false);
    });
  }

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
            <Typography variant="subtitle1" fontWeight="medium" textAlign="left">
              Data Storage Information
            </Typography>
          </Box>
          <Typography variant="body2" textAlign="left">
            By signing in, you authorize WordSmith to create a folder named "WordSmith" in your <strong>Google Drive</strong>. 
            All your character data will be stored in this folder and remains under your control.<br />
            WordSmith does not store any of your data on our servers.
          </Typography>
        </Paper>
        
        <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 2, maxWidth: '300px' }}>
          <button 
            type="button" 
            className={`gsi-material-button ${!cookiesAccepted ? 'disabled' : ''}`}
            onClick={() => handleLogin('google')}
            disabled={!cookiesAccepted}
            style={{ opacity: cookiesAccepted ? 1 : 0.6 }}
          >
            <div className="gsi-material-button-state"></div>
            <div className="gsi-material-button-content-wrapper">
              <div className="gsi-material-button-icon">
                <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                  <path fill="none" d="M0 0h48v48H0z"/>
                </svg>
              </div>
              <span className="gsi-material-button-contents">
                {cookiesAccepted ? 'Sign in with Google' : 'Accept cookies to sign in'}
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