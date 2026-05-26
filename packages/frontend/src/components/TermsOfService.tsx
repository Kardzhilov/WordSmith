import React from 'react';
import { Box, Typography, Paper, Divider, Container, Link } from '@mui/material';
import { useNavigate } from 'react-router-dom';

const TermsOfService: React.FC = () => {
  const navigate = useNavigate();

  return (
    <Container maxWidth="md" sx={{ pt: 4, pb: 8 }}>
      <Paper elevation={0} sx={{ p: 4, borderRadius: 2 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Terms of Service
        </Typography>

        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2 }}>
          Last updated: {new Date().toLocaleDateString()}
        </Typography>

        <Divider sx={{ my: 3 }} />

        <Typography variant="body1" sx={{ mb: 2 }}>
          These Terms of Service govern your access to and use of WordSmith. By using the service, you agree to these terms.
        </Typography>

        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          1. Service Description
        </Typography>

        <Typography variant="body1" sx={{ mb: 2 }}>
          WordSmith is a tabletop role-playing game companion that helps users create and manage characters, parties, and game-master content.
        </Typography>

        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          2. Accounts and Security
        </Typography>

        <Typography variant="body1" sx={{ mb: 2 }}>
          You are responsible for maintaining the confidentiality of your account credentials and for activity under your account. Notify us promptly of unauthorized use.
        </Typography>

        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          3. Acceptable Use
        </Typography>

        <Typography variant="body1" sx={{ mb: 2 }}>
          You agree not to misuse the service, including attempting unauthorized access, distributing malicious content, or violating applicable law.
        </Typography>

        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          4. User Content
        </Typography>

        <Typography variant="body1" sx={{ mb: 2 }}>
          You retain ownership of content you create. You grant WordSmith a limited license to host, process, and transmit that content solely to operate the service.
        </Typography>

        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          5. Availability and Changes
        </Typography>

        <Typography variant="body1" sx={{ mb: 2 }}>
          We may modify, suspend, or discontinue features at any time. We may also update these terms by posting revised terms in the application.
        </Typography>

        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          6. Disclaimer
        </Typography>

        <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 2 }}>
          THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED.
        </Typography>

        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          7. Limitation of Liability
        </Typography>

        <Typography variant="body1" sx={{ mb: 2 }}>
          TO THE MAXIMUM EXTENT PERMITTED BY LAW, WORDSMITH IS NOT LIABLE FOR INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR LOSS OF DATA OR PROFITS ARISING FROM USE OF THE SERVICE.
        </Typography>

        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          8. Contact
        </Typography>

        <Typography variant="body1" sx={{ mb: 2 }}>
          Questions about these terms can be sent to <Link href="mailto:wordsmithrpg@gmail.com" target="_blank" rel="noopener noreferrer">wordsmithrpg@gmail.com</Link>.
        </Typography>

        <Divider sx={{ my: 4 }} />

        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          By using WordSmith, you acknowledge that you have read and agree to these Terms of Service.
        </Typography>

        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Link
            component="button"
            variant="body2"
            onClick={() => navigate('/privacy')}
            sx={{ textDecoration: 'none' }}
          >
            View Privacy Policy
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

export default TermsOfService;
