import React from 'react';
import { Box, CircularProgress, Typography, Paper, keyframes } from '@mui/material';

interface LoadingScreenProps {
  message?: string;
}

// Define keyframes animation
const loadingAnimation = keyframes`
  0% { transform: translateX(-100%); }
  50% { transform: translateX(100%); }
  100% { transform: translateX(300%); }
`;

const LoadingScreen: React.FC<LoadingScreenProps> = ({ message = 'Loading...' }) => {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        width: '100%',
        position: 'fixed',
        top: 0,
        left: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(0, 0, 0, 0.7)'
      }}
    >
      <Paper
        elevation={3}
        sx={{
          padding: 4,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 3,
          borderRadius: 2,
          maxWidth: '90%',
          backgroundColor: (theme) => 
            theme.palette.mode === 'dark' ? '#1e1e1e' : '#ffffff'
        }}
      >
        <CircularProgress size={60} thickness={4} color="primary" />
        <Typography variant="h6" color="text.primary">
          {message}
        </Typography>
        <Box
          sx={{
            width: '100%',
            height: '4px',
            backgroundColor: 'rgba(0, 0, 0, 0.1)',
            borderRadius: '2px',
            overflow: 'hidden',
            position: 'relative',
            '&::after': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              height: '100%',
              width: '30%',
              backgroundColor: 'primary.main',
              animation: `${loadingAnimation} 1.5s infinite ease-in-out`,
              borderRadius: '2px'
            }
          }}
        />
      </Paper>
    </Box>
  );
};

export default LoadingScreen; 