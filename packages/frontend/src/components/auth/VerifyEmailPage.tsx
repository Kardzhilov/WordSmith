import { useContext, useEffect, useState } from 'react';
import { Box, Paper, Typography, Alert, CircularProgress, Stack, Link as MuiLink } from '@mui/material';
import { Link, useSearchParams } from 'react-router-dom';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import { ApiError } from '../../services/apiClient';

const VerifyEmailPage = () => {
  const [params] = useSearchParams();
  const { verifyEmail } = useContext(NativeAuthContext);
  const [status, setStatus] = useState<'pending' | 'ok' | 'err'>('pending');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = params.get('token');
    (async () => {
      if (!token) {
        setStatus('err');
        setError('Missing verification token.');
        return;
      }
      try {
        await verifyEmail(token);
        setStatus('ok');
      } catch (err) {
        setStatus('err');
        setError(err instanceof ApiError ? err.message : 'Verification failed.');
      }
    })();
  }, [params, verifyEmail]);

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 6, p: 2 }}>
      <Paper sx={{ p: 4, width: '100%', maxWidth: 420 }} elevation={3}>
        <Typography variant="h5" gutterBottom>Email verification</Typography>
        <Stack spacing={2}>
          {status === 'pending' && <CircularProgress />}
          {status === 'ok' && (
            <>
              <Alert severity="success">Your email has been verified. You can now sign in.</Alert>
              <MuiLink component={Link} to="/account/login">Sign in</MuiLink>
            </>
          )}
          {status === 'err' && (
            <>
              <Alert severity="error">{error}</Alert>
              <MuiLink component={Link} to="/account/login">Back to sign in</MuiLink>
            </>
          )}
        </Stack>
      </Paper>
    </Box>
  );
};

export default VerifyEmailPage;
