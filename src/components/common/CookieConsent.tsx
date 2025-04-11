import React, { useState, useEffect } from 'react';
import { 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  Button, 
  Typography, 
  Box,
  Link
} from '@mui/material';
import { hasAcceptedCookies, setCookieConsent } from '../../utils/cookieUtils';
import CookieIcon from '@mui/icons-material/Cookie';

interface CookieConsentProps {
  onAccept: () => void;
  onDecline: () => void;
}

const CookieConsent: React.FC<CookieConsentProps> = ({ onAccept, onDecline }) => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Only show the dialog if the user hasn't accepted cookies yet
    if (!hasAcceptedCookies()) {
      setOpen(true);
    }
  }, []);

  const handleAccept = () => {
    setCookieConsent(true);
    setOpen(false);
    onAccept();
  };

  const handleDecline = () => {
    setCookieConsent(false);
    setOpen(false);
    onDecline();
  };

  return (
    <Dialog
      open={open}
      aria-labelledby="cookie-consent-dialog-title"
      maxWidth="sm"
      fullWidth
      disableEscapeKeyDown
      sx={{ 
        '& .MuiDialog-paper': { 
          borderRadius: 2,
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)'
        } 
      }}
    >
      <DialogTitle 
        id="cookie-consent-dialog-title"
        sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 1.5,
          pb: 0,
          pt: 3
        }}
      >
        <CookieIcon color="primary" fontSize="large" />
        <Typography variant="h6" component="span">
          Cookie Consent
        </Typography>
      </DialogTitle>
      
      <DialogContent sx={{ mt: 1 }}>
        <Typography variant="body1" paragraph>
          WordSmith uses cookies to enhance your experience and keep you logged in between visits. 
          We only use essential cookies necessary for authentication and to remember your session.
        </Typography>
        
        <Typography variant="body1" paragraph>
          Your data is stored in your Google Drive, not on our servers. The cookies we use simply
          help maintain your login state so you don't need to log in every time you visit.
        </Typography>
        
        <Box 
          sx={{
            backgroundColor: 'rgba(25, 118, 210, 0.08)',
            p: 2,
            borderRadius: 1,
            mt: 2,
            border: '1px solid rgba(25, 118, 210, 0.2)',
          }}
        >
          <Typography variant="body2" sx={{ fontStyle: 'italic' }}>
            This site complies with the EU Cookie Law (ePrivacy Directive). By accepting, you consent 
            to our use of cookies as described in our {' '}
            <Link href="/privacy" target="_blank" underline="hover">
              privacy policy
            </Link>.
          </Typography>
        </Box>
      </DialogContent>
      
      <DialogActions sx={{ p: 3, pt: 2 }}>
        <Button 
          onClick={handleDecline} 
          color="inherit"
          sx={{ fontWeight: 500 }}
        >
          Decline
        </Button>
        <Button 
          onClick={handleAccept} 
          variant="contained" 
          color="primary"
          sx={{ fontWeight: 500 }}
        >
          Accept
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CookieConsent; 