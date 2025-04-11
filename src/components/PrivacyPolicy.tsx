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
        
        <Typography variant="subtitle2" color="text.secondary" paragraph>
          Last updated: {new Date().toLocaleDateString()}
        </Typography>
        
        <Divider sx={{ my: 3 }} />
        
        <Typography variant="body1" paragraph>
          Welcome to WordSmith. This Privacy Policy explains how we collect, use, and protect your information when you use our application.
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          1. Information We Collect
        </Typography>
        
        <Typography variant="body1" paragraph>
          <strong>Personal Information:</strong> We do not collect or store your personal information on our servers. When you authenticate with Google, we receive your email address for identification purposes, but this is only stored in your browser cookies.
        </Typography>
        
        <Typography variant="body1" paragraph>
          <strong>Google Drive Data:</strong> WordSmith creates a folder named "WordSmith" in your Google Drive to store your character data. This data remains under your control in your Google Drive account. We cannot access your data without your explicit permission granted through Google's authentication process.
        </Typography>
        
        <Typography variant="body1" paragraph>
          <strong>Cookies:</strong> We use essential cookies to maintain your login session. These cookies are stored on your device and contain encrypted authentication tokens and basic user information (such as your email address).
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          2. How We Use Your Information
        </Typography>
        
        <Typography variant="body1" paragraph>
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
        
        <Typography variant="body1" paragraph>
          <strong>Server Storage:</strong> WordSmith does not store your character data on our servers. All your data is stored in your personal Google Drive account.
        </Typography>
        
        <Typography variant="body1" paragraph>
          <strong>Local Storage:</strong> Some preferences and settings may be stored locally in your browser's storage.
        </Typography>
        
        <Typography variant="body1" paragraph>
          <strong>Security:</strong> We use industry-standard security measures, including relying on Google's authentication and encryption, to protect your data. However, no method of transmission over the Internet is 100% secure.
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          4. Cookies Policy
        </Typography>
        
        <Typography variant="body1" paragraph>
          WordSmith uses only essential cookies, which are necessary for the application to function properly:
        </Typography>
        
        <Typography component="ul" sx={{ pl: 4 }}>
          <li>
            <Typography variant="body1">
              <strong>wordsmith_auth:</strong> Indicates whether you are currently authenticated
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              <strong>wordsmith_user_email:</strong> Stores your email address for identification
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              <strong>wordsmith_cookie_consent:</strong> Records your cookie consent preference
            </Typography>
          </li>
        </Typography>
        
        <Typography variant="body1" paragraph>
          These cookies are stored for a maximum of 30 days (except the consent cookie, which is stored for 365 days). You can clear these cookies at any time through your browser settings.
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          5. Third-Party Services
        </Typography>
        
        <Typography variant="body1" paragraph>
          WordSmith uses the following third-party services:
        </Typography>
        
        <Typography component="ul" sx={{ pl: 4 }}>
          <li>
            <Typography variant="body1">
              <strong>Google Authentication and Drive API:</strong> We use Google's services to authenticate you and to store your data in Google Drive. Google's privacy policy applies to their handling of your data, which you can review at <Link href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">https://policies.google.com/privacy</Link>.
            </Typography>
          </li>
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          6. Your Rights
        </Typography>
        
        <Typography variant="body1" paragraph>
          Since your data is stored in your Google Drive account, you have complete control over it. You can:
        </Typography>
        
        <Typography component="ul" sx={{ pl: 4 }}>
          <li>
            <Typography variant="body1">
              Access and modify your data directly in Google Drive
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Delete the WordSmith folder from your Google Drive at any time
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Revoke WordSmith's access to your Google Drive through your Google Account settings
            </Typography>
          </li>
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          7. Changes to This Privacy Policy
        </Typography>
        
        <Typography variant="body1" paragraph>
          We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last updated" date.
        </Typography>
        
        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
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