import React from 'react';
import { Box, Typography } from '@mui/material';

const CombatSubPage: React.FC = () => {
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" component="h2" gutterBottom>
        Combat
      </Typography>
      <Typography variant="body1" color="text.secondary">
        Combat page - Initiative tracking and combat management coming soon!
      </Typography>
    </Box>
  );
};

export default CombatSubPage;
