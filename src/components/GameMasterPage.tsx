import React from 'react';
import { Box, Typography, Container } from '@mui/material';
import styles from './GameMasterPage.module.css';

const GameMasterPage: React.FC = () => {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box className={styles.gameMasterPage}>
        <Typography variant="h4" component="h1" gutterBottom>
          Game Master Tools
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Game Master features are coming soon! This page will include tools for managing campaigns, 
          tracking initiative, and other DM utilities.
        </Typography>
      </Box>
    </Container>
  );
};

export default GameMasterPage;
