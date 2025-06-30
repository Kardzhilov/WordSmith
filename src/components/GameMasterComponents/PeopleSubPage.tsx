import React from 'react';
import { Box, Typography } from '@mui/material';

const PeopleSubPage: React.FC = () => {
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" component="h2" gutterBottom>
        People
      </Typography>
      <Typography variant="body1" color="text.secondary">
        People page - NPC management and character tracking coming soon!
      </Typography>
    </Box>
  );
};

export default PeopleSubPage;
