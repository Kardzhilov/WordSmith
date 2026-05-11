import { useContext, useEffect, useState } from 'react';
import {
  Box, Button, Paper, TextField, Typography, Alert, Stack,
  List, ListItem, ListItemText, Divider, IconButton, CircularProgress,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { Navigate } from 'react-router-dom';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import { ApiError, apiRequest } from '../../services/apiClient';

interface CharacterSummary {
  id: string;
  name: string;
  species?: string | null;
  level?: number | null;
}

const NativeAccountPage = () => {
  const { user, isReady, signOut } = useContext(NativeAuthContext);
  const [chars, setChars] = useState<CharacterSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [species, setSpecies] = useState('');
  const [creating, setCreating] = useState(false);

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
      </Paper>
    </Box>
  );
};

export default NativeAccountPage;
