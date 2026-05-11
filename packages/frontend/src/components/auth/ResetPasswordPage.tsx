import { useContext, useState } from 'react';
import { Box, Button, Paper, TextField, Typography, Alert, Stack, Link as MuiLink } from '@mui/material';
import { Link, useSearchParams } from 'react-router-dom';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import { ApiError } from '../../services/apiClient';

const ResetPasswordPage = () => {
  const [params] = useSearchParams();
  const { resetPassword } = useContext(NativeAuthContext);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const token = params.get('token');
    if (!token) { setError('Missing token.'); return; }
    setSubmitting(true);
    try {
      await resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Reset failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 6, p: 2 }}>
      <Paper sx={{ p: 4, width: '100%', maxWidth: 420 }} elevation={3}>
        <Typography variant="h5" gutterBottom>Choose a new password</Typography>
        {done ? (
          <Stack spacing={2}>
            <Alert severity="success">Password updated. You can now sign in.</Alert>
            <MuiLink component={Link} to="/account/login">Sign in</MuiLink>
          </Stack>
        ) : (
          <form onSubmit={onSubmit}>
            <Stack spacing={2}>
              {error && <Alert severity="error">{error}</Alert>}
              <TextField label="New password" type="password" value={password}
                onChange={(e) => setPassword(e.target.value)} required fullWidth
                autoComplete="new-password" slotProps={{ htmlInput: { minLength: 10 } }} />
              <Button type="submit" variant="contained" disabled={submitting} fullWidth>
                {submitting ? 'Saving…' : 'Set new password'}
              </Button>
            </Stack>
          </form>
        )}
      </Paper>
    </Box>
  );
};

export default ResetPasswordPage;
