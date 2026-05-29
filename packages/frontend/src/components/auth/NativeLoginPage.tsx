import { useContext, useState } from 'react';
import { Box, Button, Paper, TextField, Typography, Alert, Stack, Link as MuiLink } from '@mui/material';
import { Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import { ApiError } from '../../services/apiClient';

interface LocationState {
  from?: string;
}

const NativeLoginPage = () => {
  const { signIn, user } = useContext(NativeAuthContext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as LocationState)?.from ?? '/characters';

  // Already logged in — send to destination
  if (user) return <Navigate to={from} replace />;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signIn(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sign-in failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 6, p: 2 }}>
      <Paper sx={{ p: 4, width: '100%', maxWidth: 420 }} elevation={3}>
        <Typography variant="h5" gutterBottom>Sign in to WordSmith</Typography>
        <form onSubmit={onSubmit}>
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField label="Email" type="email" autoComplete="email"
              value={email} onChange={(e) => setEmail(e.target.value)} required fullWidth />
            <TextField label="Password" type="password" autoComplete="current-password"
              value={password} onChange={(e) => setPassword(e.target.value)} required fullWidth />
            <Button type="submit" variant="contained" disabled={submitting} fullWidth>
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
              <MuiLink component={Link} to="/account/register" state={{ from }}>Create account</MuiLink>
              <MuiLink component={Link} to="/account/forgot">Forgot password?</MuiLink>
            </Stack>
            <MuiLink component={Link} to="/login" sx={{ alignSelf: 'center' }}>
              ← Back to main login page
            </MuiLink>
          </Stack>
        </form>
      </Paper>
    </Box>
  );
};

export default NativeLoginPage;
