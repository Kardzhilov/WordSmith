/**
 * OAuth2 Callback Handler
 * 
 * Handles the redirect from Google OAuth with authorization code.
 * Exchanges code for access and refresh tokens, stores them, and redirects to the app.
 */

import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, CircularProgress, Typography, Alert } from '@mui/material';
import {
  exchangeCodeForTokens,
  retrievePkceData
} from '../logic/utils/pkceUtils';
import { storeTokens } from '../logic/utils/tokenStorage';
import logger from '../utils/logger';

export function OAuth2Callback() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const hasProcessedRef = useRef(false);

  useEffect(() => {
    const handleCallback = async () => {
      // Prevent double processing (React Strict Mode runs effects twice)
      // Using ref instead of state because refs update immediately, while state updates are async
      if (hasProcessedRef.current) {
        logger.debug('[OAuth2Callback] Already processed, skipping duplicate effect...');
        return;
      }
      
      hasProcessedRef.current = true;
      
      try {
        logger.debug('[OAuth2Callback] Processing callback...');
        
        // Parse URL parameters
        const params = new URLSearchParams(window.location.search);
        const code = params.get('code');
        const state = params.get('state');
        const errorParam = params.get('error');

        // Handle error from Google
        if (errorParam) {
          const errorDescription = params.get('error_description') || errorParam;
          throw new Error(`OAuth error: ${errorDescription}`);
        }

        if (!code) {
          throw new Error('No authorization code received from Google');
        }

        logger.debug('[OAuth2Callback] Authorization code received');

        // Retrieve PKCE data from session storage
        const pkceData = retrievePkceData();
        
        if (!pkceData) {
          throw new Error('PKCE data not found. This usually happens when you start login on a different domain (e.g., network IP) than the OAuth callback (e.g., localhost). Please access the app from http://localhost:5173/ and try signing in again.');
        }
        
        const { verifier, state: storedState } = pkceData;

        if (!verifier || !storedState) {
          throw new Error('Invalid PKCE data. Please access the app from http://localhost:5173/ and try signing in again.');
        }

        // Verify state (CSRF protection)
        if (state !== storedState) {
          throw new Error('State mismatch. Possible CSRF attack. Please try again.');
        }

        logger.debug('[OAuth2Callback] State verified, exchanging code for tokens...');

        // Get redirect URI — must match what was used in LoginPage
        const redirectUri = window.location.hostname === 'localhost'
                           ? `${window.location.origin}/oauth2callback`
                           : (import.meta.env.VITE_OAUTH_REDIRECT_URI || `${window.location.origin}/oauth2callback`);

        // Exchange authorization code for tokens
        const tokenData = await exchangeCodeForTokens(
          import.meta.env.VITE_GOOGLE_CLIENT_ID,
          import.meta.env.VITE_GOOGLE_CLIENT_SECRET,
          code,
          verifier,
          redirectUri
        );

        logger.debug('[OAuth2Callback] Tokens received:', {
          hasAccessToken: !!tokenData.access_token,
          hasRefreshToken: !!tokenData.refresh_token,
          expiresIn: tokenData.expires_in
        });

        // Store tokens in localStorage
        storeTokens(
          tokenData.access_token,
          tokenData.refresh_token,
          tokenData.expires_in
        );

        logger.debug('[OAuth2Callback] Tokens stored successfully');

        // Fetch user info to get email
        try {
          logger.debug('[OAuth2Callback] Fetching user info...');
          const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: {
              'Authorization': `Bearer ${tokenData.access_token}`
            }
          });
          
          if (userInfoResponse.ok) {
            const userInfo = await userInfoResponse.json();
            logger.debug('[OAuth2Callback] Got user info:', { email: userInfo.email });
            
            if (userInfo.email) {
              const { storeUserEmail } = await import('../logic/utils/tokenStorage');
              storeUserEmail(userInfo.email);
            }
          }
        } catch (error) {
          logger.error('[OAuth2Callback] Error fetching user info:', error);
          // Non-fatal - we can get it later
        }

        logger.debug('[OAuth2Callback] Authentication complete, redirecting...');
        
        // Redirect with full page reload so AuthContext can detect the new session
        // This ensures the session check useEffect runs again
        window.location.href = '/characters';
        
      } catch (err: unknown) {
        const error = err as Error;
        logger.error('[OAuth2Callback] Error during callback:', error);
        setError(error.message || 'An unknown error occurred during authentication');
        // Note: We don't reset hasProcessedRef here - if there's an error, we don't want to retry automatically
      }
    };

    handleCallback();
  }, [navigate]);

  if (error) {
    return (
      <Box sx={{ 
        p: 4, 
        textAlign: 'center',
        maxWidth: 600,
        margin: '0 auto',
        mt: 8
      }}>
        <Alert severity="error" sx={{ mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Authentication Failed
          </Typography>
          <Typography variant="body2" sx={{ mb: 2 }}>
            {error}
          </Typography>
        </Alert>
        <Typography variant="body2" sx={{ mt: 2 }}>
          Please{' '}
          <a 
            href="/" 
            style={{ 
              color: 'inherit', 
              textDecoration: 'underline',
              cursor: 'pointer'
            }}
          >
            return to the home page
          </a>
          {' '}and try signing in again.
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ 
      p: 4, 
      textAlign: 'center',
      mt: 8
    }}>
      <CircularProgress size={60} />
      <Typography variant="h6" sx={{ mt: 3 }}>
        Completing sign-in...
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        Please wait while we set up your session
      </Typography>
    </Box>
  );
}
