import { useContext, useState } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, TextField, Typography, Alert, Stack, CircularProgress,
  Stepper, Step, StepLabel, Divider,
} from '@mui/material';
import CloudSyncIcon from '@mui/icons-material/CloudSync';
import { AuthContext } from './contexts/AuthContextProvider';
import { NativeAuthContext } from './contexts/NativeAuthContext';
import { apiRequest, apiLogin, apiRegister, ApiError } from '../services/apiClient';
import type { MigrationResultResponse } from '@wordsmith/shared';

interface Props {
  open: boolean;
  onClose: () => void;
}

type Step = 'auth' | 'confirm' | 'running' | 'done' | 'error';

const MigrationModal: React.FC<Props> = ({ open, onClose }) => {
  const { getValidAccessToken } = useContext(AuthContext);
  const { user: nativeUser } = useContext(NativeAuthContext);

  const [step, setStep] = useState<Step>('auth');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<MigrationResultResponse | null>(null);
  const [migrationError, setMigrationError] = useState<string | null>(null);

  // If native user is already signed in, skip step 1
  const effectiveStep = nativeUser && step === 'auth' ? 'confirm' : step;

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await apiRegister({ email, password, displayName });
        // Registration requires email verification — guide user
        setAuthError('Account created. Check Mailpit (dev) or your inbox for a verification email, then come back and use "Sign in" mode.');
        setMode('login');
        setSubmitting(false);
        return;
      }
      await apiLogin({ email, password });
      setStep('confirm');
    } catch (err) {
      setAuthError(err instanceof ApiError ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMigrate = async () => {
    setStep('running');
    setMigrationError(null);
    try {
      const googleAccessToken = await getValidAccessToken();
      if (!googleAccessToken) throw new Error('Could not get Google access token. Please sign in with Google again.');
      const res = await apiRequest<MigrationResultResponse>('/migrate', {
        method: 'POST',
        body: { googleAccessToken },
      });
      setResult(res);
      setStep('done');
    } catch (err) {
      setMigrationError(err instanceof ApiError ? err.message : String(err));
      setStep('error');
    }
  };

  const handleClose = () => {
    if (step === 'running') return; // don't allow close during migration
    setStep('auth');
    setAuthError(null);
    setMigrationError(null);
    setResult(null);
    setEmail('');
    setPassword('');
    setDisplayName('');
    onClose();
  };

  const stepLabels = ['Sign in to WordSmith account', 'Confirm migration', 'Done'];
  const activeStep = effectiveStep === 'auth' ? 0 : effectiveStep === 'confirm' ? 1 : 2;

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <CloudSyncIcon color="primary" />
        Migrate Drive data to WordSmith
      </DialogTitle>

      <DialogContent>
        <Alert severity="info" sx={{ mb: 2 }}>
          This copies your characters, monsters, party, and preferences from Google Drive into WordSmith's database.
          <strong> Your Drive files will not be deleted.</strong>
        </Alert>

        <Stepper activeStep={activeStep} sx={{ mb: 3 }}>
          {stepLabels.map((label) => (
            <Step key={label}><StepLabel>{label}</StepLabel></Step>
          ))}
        </Stepper>

        {/* Step 1: native auth */}
        {effectiveStep === 'auth' && (
          <form id="migration-auth-form" onSubmit={handleAuth}>
            <Stack spacing={2}>
              <Typography variant="body2" color="text.secondary">
                Sign in (or create) a WordSmith email account to receive your data.
                Use the same email as your Google account to link them automatically.
              </Typography>
              {authError && <Alert severity={authError.includes('created') ? 'success' : 'error'}>{authError}</Alert>}
              {mode === 'register' && (
                <TextField label="Display name" value={displayName} required fullWidth
                  onChange={(e) => setDisplayName(e.target.value)} />
              )}
              <TextField label="Email" type="email" value={email} required fullWidth
                autoComplete="email" onChange={(e) => setEmail(e.target.value)} />
              <TextField label="Password" type="password" value={password} required fullWidth
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                onChange={(e) => setPassword(e.target.value)}
                slotProps={{ htmlInput: { minLength: 10 } }}
                helperText={mode === 'register' ? 'Minimum 10 characters' : undefined} />
              <Button variant="text" size="small" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setAuthError(null); }}>
                {mode === 'login' ? "Don't have an account? Register" : 'Already have an account? Sign in'}
              </Button>
            </Stack>
          </form>
        )}

        {/* Step 2: confirm */}
        {effectiveStep === 'confirm' && (
          <Stack spacing={2}>
            <Typography>
              Signed in as <strong>{nativeUser?.email ?? email}</strong>.
            </Typography>
            <Divider />
            <Typography variant="body2">
              Clicking <strong>Start migration</strong> will copy:
            </Typography>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              <li>All characters from <code>WordSmith/</code> in your Drive</li>
              <li>Custom monsters from <code>WordSmith/GameMaster/</code></li>
              <li>Party data from <code>WordSmith/party/</code></li>
              <li>User preferences from <code>WordSmith/misc/</code></li>
              <li>Current combat state</li>
            </ul>
            <Alert severity="warning">
              After migration your account switches to API storage. Future saves go to the database.
              Your Drive folder is <strong>not</strong> modified or deleted.
            </Alert>
          </Stack>
        )}

        {/* Running */}
        {step === 'running' && (
          <Stack sx={{ alignItems: 'center', py: 3 }} spacing={2}>
            <CircularProgress />
            <Typography>Migrating your data… this may take a moment.</Typography>
          </Stack>
        )}

        {/* Done */}
        {step === 'done' && result && (
          <Stack spacing={1}>
            <Alert severity="success">Migration complete!</Alert>
            <Typography variant="body2">Imported:</Typography>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              <li>Characters: {result.characters}</li>
              <li>Custom monsters: {result.monsters}</li>
              <li>Parties: {result.parties}</li>
              <li>Preferences: {result.preferences ? 'yes' : 'no'}</li>
              <li>Combat state: {result.combat ? 'yes' : 'no'}</li>
            </ul>
            <Typography variant="body2" color="text.secondary">
              Your account now uses WordSmith's database. Sign in at /login with your email and password next time.
            </Typography>
          </Stack>
        )}

        {/* Error */}
        {step === 'error' && (
          <Alert severity="error">{migrationError}</Alert>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} disabled={step === 'running'}>
          {step === 'done' ? 'Close' : 'Cancel'}
        </Button>
        {effectiveStep === 'auth' && (
          <Button type="submit" form="migration-auth-form" variant="contained" disabled={submitting}>
            {submitting ? 'Signing in…' : mode === 'login' ? 'Sign in' : 'Register'}
          </Button>
        )}
        {effectiveStep === 'confirm' && (
          <Button variant="contained" color="primary" onClick={handleMigrate} startIcon={<CloudSyncIcon />}>
            Start migration
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default MigrationModal;
