import { useContext, useState } from 'react';
import { Box, Button, Paper, TextField, Typography, Alert, Stack, Link as MuiLink } from '@mui/material';
import { Link, useLocation } from 'react-router-dom';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import { ApiError } from '../../services/apiClient';

interface LocationState {
  from?: string;
}

const NativeRegisterPage = () => {
  const { register } = useContext(NativeAuthContext);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const location = useLocation();
  const from = (location.state as LocationState)?.from ?? '/characters';

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register({ email, password, displayName });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 6, p: 2 }}>
      <Paper sx={{ p: 4, width: '100%', maxWidth: 460 }} elevation={3}>
        <Typography variant="h5" gutterBottom>Create your WordSmith account</Typography>
        {done ? (
          <Stack spacing={2}>
            <Alert severity="success">
              Account created. Check your inbox for a verification email, then sign in.
            </Alert>
            <MuiLink component={Link} to="/account/login" state={{ from }}>Back to sign in</MuiLink>
          </Stack>
        ) : (
          <form onSubmit={onSubmit}>
            <Stack spacing={2}>
              {error && <Alert severity="error">{error}</Alert>}
              <TextField label="Display name" value={displayName}
                onChange={(e) => setDisplayName(e.target.value)} required fullWidth
                autoComplete="name" />
              <TextField label="Email" type="email" value={email}
                onChange={(e) => setEmail(e.target.value)} required fullWidth
                autoComplete="email" />
              <TextField label="Password" type="password" value={password}
                onChange={(e) => setPassword(e.target.value)} required fullWidth
                autoComplete="new-password" slotProps={{ htmlInput: { minLength: 10 } }}
                helperText="Minimum 10 characters" />
              <Button type="submit" variant="contained" disabled={submitting} fullWidth>
                {submitting ? 'Creating…' : 'Create account'}
              </Button>
              <MuiLink component={Link} to="/account/login" state={{ from }} sx={{ alignSelf: 'center' }}>
                Already have an account? Sign in
              </MuiLink>
            </Stack>
          </form>
        )}
      </Paper>
    </Box>
  );
};

export default NativeRegisterPage;
