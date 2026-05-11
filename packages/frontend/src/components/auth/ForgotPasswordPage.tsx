import { useContext, useState } from 'react';
import { Box, Button, Paper, TextField, Typography, Alert, Stack, Link as MuiLink } from '@mui/material';
import { Link } from 'react-router-dom';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import { ApiError } from '../../services/apiClient';

const ForgotPasswordPage = () => {
  const { forgotPassword } = useContext(NativeAuthContext);
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await forgotPassword(email);
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Request failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 6, p: 2 }}>
      <Paper sx={{ p: 4, width: '100%', maxWidth: 420 }} elevation={3}>
        <Typography variant="h5" gutterBottom>Reset your password</Typography>
        {done ? (
          <Alert severity="success">
            If an account exists for that email, a reset link has been sent.
          </Alert>
        ) : (
          <form onSubmit={onSubmit}>
            <Stack spacing={2}>
              {error && <Alert severity="error">{error}</Alert>}
              <TextField label="Email" type="email" value={email}
                onChange={(e) => setEmail(e.target.value)} required fullWidth />
              <Button type="submit" variant="contained" disabled={submitting} fullWidth>
                {submitting ? 'Sending…' : 'Send reset link'}
              </Button>
              <MuiLink component={Link} to="/account/login" sx={{ alignSelf: 'center' }}>
                Back to sign in
              </MuiLink>
            </Stack>
          </form>
        )}
      </Paper>
    </Box>
  );
};

export default ForgotPasswordPage;
