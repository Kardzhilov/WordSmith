import React from 'react';
import { Box, CircularProgress, Typography, Paper } from '@mui/material';

interface LoadingScreenProps {
  message?: string;
}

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
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        overflow: 'hidden'
      }}
    >
      <Paper
        elevation={3}
        sx={{
          width: 280,
          height: 280,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 2,
          backgroundColor: (theme) => 
            theme.palette.mode === 'dark' ? '#1e1e1e' : '#ffffff',
          position: 'relative',
          overflow: 'visible',
          boxSizing: 'border-box'
        }}
      >
        {/* Large spinning circle around text */}
        <Box
          sx={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 240,
            height: 240,
            overflow: 'visible'
          }}
        >
          <CircularProgress 
            size={220} 
            thickness={2} 
            color="primary"
            disableShrink
            sx={{
              position: 'absolute',
              zIndex: 1
            }}
          />
          <Typography 
            variant="h6" 
            color="text.primary"
            sx={{
              position: 'relative',
              zIndex: 2,
              textAlign: 'center',
              maxWidth: '70%',
              px: 2,
              wordBreak: 'break-word'
            }}
          >
            {message}
          </Typography>
        </Box>
      </Paper>
    </Box>
  );
};

export default LoadingScreen; 