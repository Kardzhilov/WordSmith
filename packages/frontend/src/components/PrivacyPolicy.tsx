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
          This Privacy Policy explains how WordSmith collects, uses, and protects data when you use the application.
        </Typography>

        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          1. Information We Collect
        </Typography>

        <Typography variant="body1" sx={{ mb: 2 }}>
          <strong>Account and session data:</strong> when you sign in, we process account identifiers and session tokens required to authenticate your requests.
        </Typography>

        <Typography variant="body1" sx={{ mb: 2 }}>
          <strong>Application data:</strong> character sheets, parties, game master content, preferences, and uploaded media are stored through WordSmith services.
        </Typography>

        <Typography variant="body1" sx={{ mb: 2 }}>
          <strong>Technical data:</strong> we may process device, browser, and request metadata needed for security, reliability, and debugging.
        </Typography>

        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          2. How We Use Information
        </Typography>

        <Typography component="ul" sx={{ pl: 4 }}>
          <li>
            <Typography variant="body1">To authenticate users and maintain secure sessions</Typography>
          </li>
          <li>
            <Typography variant="body1">To store, retrieve, and sync your game data</Typography>
          </li>
          <li>
            <Typography variant="body1">To operate collaboration and sharing features</Typography>
          </li>
          <li>
            <Typography variant="body1">To improve reliability, prevent abuse, and troubleshoot issues</Typography>
          </li>
        </Typography>

        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          3. Cookies and Local Storage
        </Typography>

        <Typography variant="body1" sx={{ mb: 2 }}>
          WordSmith uses essential cookies and browser storage for consent state, session continuity, and performance. You can clear this data through your browser settings, but some features may stop working until you sign in again.
        </Typography>

        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          4. Data Retention and Security
        </Typography>

        <Typography variant="body1" sx={{ mb: 2 }}>
          We retain data for as long as needed to provide the service, comply with legal obligations, and protect platform integrity. We use reasonable technical and organizational safeguards, but no system can guarantee absolute security.
        </Typography>

        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          5. Sharing and Disclosure
        </Typography>

        <Typography variant="body1" sx={{ mb: 2 }}>
          We do not sell personal data. We may share data with infrastructure providers, or when required by law, legal process, or to protect users and the service.
        </Typography>

        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          6. Your Rights
        </Typography>

        <Typography variant="body1" sx={{ mb: 2 }}>
          You may request access, correction, or deletion of your data where applicable. You can also stop using the service at any time.
        </Typography>

        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          7. Changes to This Policy
        </Typography>

        <Typography variant="body1" sx={{ mb: 2 }}>
          We may update this policy from time to time. Material updates are reflected by revising the date at the top of this page.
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
