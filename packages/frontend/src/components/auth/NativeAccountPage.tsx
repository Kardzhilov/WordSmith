import { useContext, useEffect, useState } from 'react';
import {
  Box, Button, Paper, TextField, Typography, Alert, Stack,
  List, ListItem, ListItemText, Divider, IconButton, CircularProgress,
  Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { Navigate, useNavigate } from 'react-router-dom';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import { ApiError, apiDeleteAccount, apiRequest, API_BASE_URL, getAccessToken } from '../../services/apiClient';

interface CharacterSummary {
  id: string;
  name: string;
  species?: string | null;
  level?: number | null;
}

const NativeAccountPage = () => {
  const { user, isReady, signOut } = useContext(NativeAuthContext);
  const navigate = useNavigate();
  const [chars, setChars] = useState<CharacterSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [species, setSpecies] = useState('');
  const [creating, setCreating] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmEmail, setDeleteConfirmEmail] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const list = await apiRequest<CharacterSummary[]>('/characters');
        if (!cancelled) setChars(list);
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError ? err.message : 'Failed to load characters');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  if (!isReady) return <Box sx={{ p: 6, textAlign: 'center' }}><CircularProgress /></Box>;
  if (!user) return <Navigate to="/login" replace />;

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const created = await apiRequest<CharacterSummary>('/characters', {
        method: 'POST',
        body: { name, species: species || undefined },
      });
      setChars((prev) => [...prev, created]);
      setName('');
      setSpecies('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Create failed');
    } finally {
      setCreating(false);
    }
  };

  const onDelete = async (id: string) => {
    try {
      await apiRequest<void>(`/characters/${id}`, { method: 'DELETE' });
      setChars((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed');
    }
  };

  const onConfirmDeleteAccount = async () => {
    if (!user) return;
    setDeleteError(null);
    setDeleting(true);
    try {
      await apiDeleteAccount();
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : 'Account deletion failed');
      setDeleting(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4, p: 2 }}>
      <Paper sx={{ p: 4, width: '100%', maxWidth: 720 }} elevation={3}>
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Box>
            <Typography variant="h5">Welcome, {user.displayName}</Typography>
            <Typography variant="body2" color="text.secondary">
              {user.email} · backend: {user.storageBackend}
            </Typography>
          </Box>
          <Button variant="outlined" onClick={signOut}>Sign out</Button>
        </Stack>
        <Divider sx={{ my: 3 }} />

        <Typography variant="h6" gutterBottom>Your characters</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        {loading ? <CircularProgress size={24} /> : (
          chars.length === 0
            ? <Typography color="text.secondary">No characters yet.</Typography>
            : (
              <List dense>
                {chars.map((c) => (
                  <ListItem key={c.id} secondaryAction={
                    <IconButton edge="end" aria-label="delete" onClick={() => onDelete(c.id)}>
                      <DeleteIcon />
                    </IconButton>
                  }>
                    <ListItemText
                      primary={c.name}
                      secondary={[c.species, c.level != null ? `Level ${c.level}` : null].filter(Boolean).join(' · ')}
                    />
                  </ListItem>
                ))}
              </List>
            )
        )}

        <Divider sx={{ my: 3 }} />
        <Typography variant="h6" gutterBottom>Create a character</Typography>
        <form onSubmit={onCreate}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} required fullWidth />
            <TextField label="Species" value={species} onChange={(e) => setSpecies(e.target.value)} fullWidth />
            <Button type="submit" variant="contained" disabled={creating || !name}>
              {creating ? 'Saving…' : 'Create'}
            </Button>
          </Stack>
        </form>

        <Divider sx={{ my: 3 }} />
        <Typography variant="h6" gutterBottom>Your data</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Download a JSON file containing all of your characters, parties, custom monsters,
          preferences, and GM notes.
        </Typography>
        <Button
          variant="outlined"
          data-testid="export-account-data"
          onClick={async () => {
            try {
              const token = getAccessToken();
              const response = await fetch(`${API_BASE_URL}/auth/me/export`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
                credentials: 'include',
              });
              if (!response.ok) throw new Error(`Export failed (${response.status})`);
              const blob = await response.blob();
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `wordsmith-account-${new Date().toISOString().slice(0, 10)}.json`;
              document.body.appendChild(a);
              a.click();
              a.remove();
              URL.revokeObjectURL(url);
            } catch {
              // Fallthrough; user can retry.
            }
          }}
        >
          Export my data
        </Button>

        <Divider sx={{ my: 3 }} />
        <Typography variant="h6" gutterBottom color="error">Danger zone</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Permanently delete your account and all associated characters, parties,
          monsters, combat sessions, and notes. This cannot be undone.
        </Typography>
        <Button
          variant="outlined"
          color="error"
          data-testid="delete-account-open"
          onClick={() => { setDeleteConfirmEmail(''); setDeleteError(null); setDeleteOpen(true); }}
        >
          Delete account
        </Button>

        <Dialog
          open={deleteOpen}
          onClose={() => !deleting && setDeleteOpen(false)}
          aria-labelledby="delete-account-title"
        >
          <DialogTitle id="delete-account-title">Delete your account?</DialogTitle>
          <DialogContent>
            <DialogContentText sx={{ mb: 2 }}>
              This will permanently remove your account and all data. To confirm,
              type your email address (<strong>{user.email}</strong>) below.
            </DialogContentText>
            <TextField
              autoFocus
              fullWidth
              label="Confirm email"
              value={deleteConfirmEmail}
              onChange={(e) => setDeleteConfirmEmail(e.target.value)}
              slotProps={{ htmlInput: { 'data-testid': 'delete-account-confirm-email' } }}
            />
            {deleteError && <Alert severity="error" sx={{ mt: 2 }}>{deleteError}</Alert>}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteOpen(false)} disabled={deleting}>Cancel</Button>
            <Button
              color="error"
              variant="contained"
              onClick={onConfirmDeleteAccount}
              disabled={deleting || deleteConfirmEmail.trim().toLowerCase() !== user.email.toLowerCase()}
              data-testid="delete-account-confirm"
            >
              {deleting ? 'Deleting…' : 'Delete forever'}
            </Button>
          </DialogActions>
        </Dialog>
      </Paper>
    </Box>
  );
};

export default NativeAccountPage;
