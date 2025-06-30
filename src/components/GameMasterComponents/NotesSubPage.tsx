import React from 'react';
import { Box, Typography } from '@mui/material';

const NotesSubPage: React.FC = () => {
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" component="h2" gutterBottom>
        Notes
      </Typography>
      <Typography variant="body1" color="text.secondary">
        Notes page - Campaign notes and session management coming soon!
      </Typography>
    </Box>
  );
};

export default NotesSubPage;
