import React from 'react';
import { Box, Typography, Paper, Divider, Container, Link } from '@mui/material';
import { useNavigate } from 'react-router-dom';

const PrivacyPolicy: React.FC = () => {
  const navigate = useNavigate();
  
  return (
    <Container maxWidth="md" sx={{ pt: 4, pb: 8 }}>
      <Paper elevation={0} sx={{ p: 4, borderRadius: 2 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Privacy Policy
        </Typography>
        
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2 }}>
          Last updated: {new Date().toLocaleDateString()}
        </Typography>
        
        <Divider sx={{ my: 3 }} />
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          Welcome to WordSmith. This Privacy Policy explains how we collect, use, and protect your information when you use our application.
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          1. Information We Collect
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          <strong>Personal Information:</strong> We do not collect or store your personal information on our servers. When you authenticate with Google using OAuth 2.0, we receive your email address for identification purposes only. This information is stored locally in your browser's localStorage.
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          <strong>Google Drive Data:</strong> WordSmith creates a folder named "WordSmith" in your Google Drive to store your character data, party information, and Game Master content. All data remains under your complete control in your Google Drive account. We have zero server-side storage - everything lives in your Drive.
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          <strong>Authentication Tokens:</strong> OAuth 2.0 access tokens and refresh tokens are stored locally in your browser's localStorage to maintain your login session. These tokens are automatically refreshed when needed and expire after a period of inactivity.
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          2. How We Use Your Information
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          We use the information solely to provide and improve the WordSmith application:
        </Typography>
        
        <Typography component="ul" sx={{ pl: 4 }}>
          <li>
            <Typography variant="body1">
              To authenticate you and maintain your login session
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              To store and retrieve your character data from your Google Drive
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              To enable collaboration features if you choose to share your data with others
            </Typography>
          </li>
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          3. Data Storage and Security
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          <strong>Zero Server-Side Storage:</strong> WordSmith operates entirely in your browser and does not have any backend servers. All your character data, party information, and Game Master content is stored exclusively in your personal Google Drive account. We cannot access your data unless you are actively using the application.
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          <strong>Data Structure:</strong> Your data is organized in your Google Drive as follows:
        </Typography>
        
        <Typography component="ul" sx={{ pl: 4 }}>
          <li>
            <Typography variant="body1">
              <strong>WordSmith/</strong> - Character files (JSON format)
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              <strong>WordSmith/misc/</strong> - User preferences and metadata
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              <strong>WordSmith/GameMaster/</strong> - Campaign data, custom monsters, and NPCs
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              <strong>WordSmith/GameMaster/{`{rank}`}/</strong> - Custom monsters organized by rank (F through S)
            </Typography>
          </li>
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          <strong>Security:</strong> We rely on Google's industry-standard OAuth 2.0 authentication and Google Drive's encryption for data security. All communication with Google's APIs occurs over HTTPS. Authentication tokens are stored securely in your browser's localStorage and automatically expire after a period of inactivity. However, no method of transmission over the Internet is 100% secure.
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          4. Local Storage
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          WordSmith stores authentication and session data locally in your browser using localStorage. No cookies are used. The following data is stored:
        </Typography>
        
        <Typography component="ul" sx={{ pl: 4 }}>
          <li>
            <Typography variant="body1">
              <strong>wordsmith_access_token:</strong> OAuth 2.0 access token for Google Drive API access
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              <strong>wordsmith_refresh_token:</strong> OAuth 2.0 refresh token to obtain new access tokens
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              <strong>wordsmith_token_expiry:</strong> Timestamp when the access token expires
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              <strong>wordsmith_user_email:</strong> Your email address for display purposes
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              <strong>Folder ID cache:</strong> Cached Google Drive folder IDs to reduce API calls
            </Typography>
          </li>
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          This data is stored indefinitely in localStorage until you sign out or clear your browser data. You can clear it at any time through your browser settings.
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          5. Third-Party Services
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          WordSmith uses the following third-party services:
        </Typography>
        
        <Typography component="ul" sx={{ pl: 4 }}>
          <li>
            <Typography variant="body1">
              <strong>Google OAuth 2.0 and Drive API:</strong> We use Google's OAuth 2.0 for authentication and the Google Drive API v3 to read/write files in your Drive. We request the "drive" scope which grants access to all files and folders in your Google Drive. This broad access is necessary for features like accessing shared party folders created by other users.
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              <strong>PKCE Authorization Code Flow:</strong> We use OAuth 2.0 PKCE (Proof Key for Code Exchange) for secure authentication without exposing client secrets in the browser. Authorization codes and PKCE verifiers are temporarily stored in sessionStorage during the login flow and immediately cleared after token exchange.
            </Typography>
          </li>
        </Typography>
        
        <Typography variant="body1" sx={{ mt: 2, mb: 2 }}>
          WordSmith's use and transfer of information received from Google APIs adheres to the <Link href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">Google API Services User Data Policy</Link>, including the <Link href="https://developers.google.com/terms/api-services-user-data-policy#additional_requirements_for_specific_api_scopes" target="_blank" rel="noopener noreferrer">Limited Use requirements</Link>.
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          Key commitments under this policy:
        </Typography>
        
        <Typography component="ul" sx={{ pl: 4 }}>
          <li>
            <Typography variant="body1">
              We only request access to Google user data that is necessary to provide or improve user-facing features
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              We do not transfer Google user data to others unless necessary to provide or improve user-facing features, comply with applicable law, or as part of a merger, acquisition, or sale of assets with notice to users
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              We do not use or transfer Google user data for serving advertisements
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              We do not allow humans to read user data unless: (a) we have your explicit consent, (b) it's necessary for security purposes, (c) to comply with applicable law, or (d) the data is aggregated and anonymized
            </Typography>
          </li>
        </Typography>
        
        <Typography variant="body1" sx={{ mt: 2, mb: 2 }}>
          Additional Google policies that apply:
        </Typography>
        
        <Typography component="ul" sx={{ pl: 4 }}>
          <li>
            <Typography variant="body1">
              Google Privacy Policy: <Link href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">https://policies.google.com/privacy</Link>
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Google Terms of Service: <Link href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer">https://policies.google.com/terms</Link>
            </Typography>
          </li>
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          6. Your Rights and Data Control
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          Since your data is stored exclusively in your Google Drive account, you have complete control over it:
        </Typography>
        
        <Typography component="ul" sx={{ pl: 4 }}>
          <li>
            <Typography variant="body1">
              <strong>Access:</strong> View and modify your character files, party data, and Game Master content directly in Google Drive at any time
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              <strong>Export:</strong> All data is stored as JSON files which you can download and back up from Google Drive
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              <strong>Delete:</strong> Remove the WordSmith folder and all its contents from your Google Drive whenever you wish
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              <strong>Revoke Access:</strong> Disconnect WordSmith's access to your Google Drive through your Google Account settings at <Link href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer">myaccount.google.com/permissions</Link>
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              <strong>Sign Out:</strong> Signing out of WordSmith will clear all locally stored authentication tokens and session data
            </Typography>
          </li>
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          7. Changes to This Privacy Policy
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last updated" date.
        </Typography>
        
        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Link 
            component="button" 
            variant="body2" 
            onClick={() => navigate('/tos')}
            sx={{ textDecoration: 'none' }}
          >
            View Terms of Service
          </Link>
          <Link 
            component="button" 
            variant="body2" 
            onClick={() => navigate(-1)}
            sx={{ textDecoration: 'none' }}
          >
            Return to previous page
          </Link>
        </Box>
      </Paper>
    </Container>
  );
};

export default PrivacyPolicy; 