import { useNavigate, useLocation, Link as RouterLink } from 'react-router-dom';
import { useContext, useEffect, useState } from 'react';
import { NativeAuthContext } from './contexts/NativeAuthContext';
import { ApiError } from '../services/apiClient';
import {
  Box, Typography, Paper, TextField, Button, Stack,
  Alert, Link as MuiLink,
} from '@mui/material';
import LoadingScreen from './common/LoadingScreen';
import InfoIcon from '@mui/icons-material/Info';
import CookieConsent from './common/CookieConsent';
import { hasAcceptedCookies } from '../utils/cookieUtils';
import { ConnectivityContext } from '../contexts/ConnectivityContext';
import logger from '../utils/logger';

interface LocationState {
  from?: {
    pathname: string;
  };
}

const LoginPage = () => {
  const { user: nativeUser, signIn: nativeSignIn } = useContext(NativeAuthContext);
  const { isOnline } = useContext(ConnectivityContext);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [cookiesAccepted, setCookiesAccepted] = useState(hasAcceptedCookies());
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nativeError, setNativeError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (nativeUser) {
      setIsRedirecting(true);
      const redirectTimer = setTimeout(() => {
        const state = location.state as LocationState;
        const from = state?.from?.pathname || sessionStorage.getItem('loginRedirectPath') || '/characters';
        sessionStorage.removeItem('loginRedirectPath');
        logger.debug("Redirecting after login to:", from);
        navigate(from, { replace: true });
      }, 800);

      return () => clearTimeout(redirectTimer);
    }
  }, [nativeUser, navigate, location.state]);

  useEffect(() => {
    setCookiesAccepted(hasAcceptedCookies());
  }, []);

  const handleNativeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNativeError(null);
    setSubmitting(true);
    try {
      await nativeSignIn(email, password);
    } catch (err) {
      setNativeError(err instanceof ApiError ? err.message : 'Sign-in failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCookieAccept = () => {
    setCookiesAccepted(true);
  };

  const handleCookieDecline = () => {
    setCookiesAccepted(false);
  };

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
      paddingTop: { xs: '80px', sm: '100px' },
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
              Data Storage
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ textAlign: 'left' }}>
            Your character data is securely stored on the WordSmith server.
          </Typography>
        </Paper>

        <Paper elevation={1} sx={{ width: '100%', maxWidth: 360, p: 3 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 'medium', mb: 2 }}>
            Sign in with email & password
          </Typography>
          <form onSubmit={handleNativeSubmit}>
            <Stack spacing={2}>
              {nativeError && <Alert severity="error">{nativeError}</Alert>}
              <TextField
                label="Email" type="email" fullWidth size="small"
                value={email} onChange={(e) => setEmail(e.target.value)}
                autoComplete="email" required disabled={!isOnline}
              />
              <TextField
                label="Password" type="password" fullWidth size="small"
                value={password} onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password" required disabled={!isOnline}
                slotProps={{ htmlInput: { minLength: 10 } }}
              />
              <Button type="submit" variant="contained" fullWidth
                disabled={submitting || !isOnline || !cookiesAccepted}>
                {submitting ? 'Signing in…' : 'Sign in'}
              </Button>
              <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                <MuiLink component={RouterLink} to="/account/register">Create account</MuiLink>
                <MuiLink component={RouterLink} to="/account/forgot">Forgot password?</MuiLink>
              </Stack>
            </Stack>
          </form>
        </Paper>
      </Box>

      <CookieConsent 
        onAccept={handleCookieAccept} 
        onDecline={handleCookieDecline} 
      />
    </Box>
  );
};

export default LoginPage;
