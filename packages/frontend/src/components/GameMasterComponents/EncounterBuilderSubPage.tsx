import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import RemoveIcon from '@mui/icons-material/Remove';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import SaveIcon from '@mui/icons-material/Save';
import type {
  EncounterDifficultySnapshot,
  EncounterParticipantTemplate,
  SavedEncounter,
} from '@wordsmith/shared';
import { useParty } from '../contexts/PartyContext';
import { CombinedMonster, monsterService } from '../../services/monsterService';
import {
  createSavedEncounter,
  listSavedEncounters,
} from '../../services/savedEncounterService';
import { loadEncounterSimulationInputs } from '../../services/encounterSimulationInputService';
import { runEncounterSimulation } from '../../services/encounterSimulationWorkerPool';
import type { EncounterSimulationJobHandle, EncounterSimulationWorkerResult } from '../../services/encounterSimulationWorkerPool';
import { normalizeParticipants } from '../../logic/encounterSimulator/normalizeParticipants';
import { getMonsterThreatLevel } from '../../types/Monster';
import logger from '../../utils/logger';

interface EncounterRosterItem {
  key: string;
  monster: CombinedMonster;
  quantity: number;
}

interface EncounterBuilderSubPageProps {
  onStartCombat?: (monsters: Array<{ monster: CombinedMonster; quantity: number }>) => void;
}

const monsterKey = (monster: CombinedMonster): string => (
  '_customMonsterId' in monster
    ? `custom-${monster._customMonsterId}`
    : `static-${monster._rank}-${monster.name}-${monster._sourceFile}`
);

const slug = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const formatSeconds = (elapsedMs: number): string => `${(elapsedMs / 1000).toFixed(1)}s`;

const formatRate = (trialsPerSecond: number): string => `${Math.round(trialsPerSecond)} trials/sec`;

const averagePartyLevel = (members: Array<{ level?: number }>): number => {
  if (members.length === 0) return 0;
  const total = members.reduce((sum, member) => sum + (member.level ?? 0), 0);
  return Math.round((total / members.length) * 10) / 10;
};

const buildTemplate = (item: EncounterRosterItem): EncounterParticipantTemplate => {
  if ('_customMonsterId' in item.monster) {
    return {
      kind: 'customMonster',
      customMonsterId: item.monster._customMonsterId,
      rank: item.monster._rank,
      name: item.monster.name,
      quantity: item.quantity,
      snapshot: item.monster,
    };
  }
  return {
    kind: 'staticMonster',
    rank: item.monster._rank,
    name: item.monster.name,
    quantity: item.quantity,
    sourceFile: item.monster._sourceFile,
  };
};

const findMonsterForTemplate = (
  template: EncounterParticipantTemplate,
  monsters: CombinedMonster[],
): CombinedMonster | undefined => {
  if (template.kind === 'customMonster') {
    return monsters.find((monster) => '_customMonsterId' in monster && monster._customMonsterId === template.customMonsterId);
  }
  if (template.kind === 'staticMonster') {
    return monsters.find((monster) => (
      !('_customMonsterId' in monster) &&
      monster.name === template.name &&
      monster._rank === template.rank &&
      (template.sourceFile === undefined || monster._sourceFile === template.sourceFile)
    ));
  }
  return undefined;
};

const EncounterBuilderSubPage: React.FC<EncounterBuilderSubPageProps> = ({ onStartCombat }) => {
  const { party, isLoadingParty } = useParty();
  const [monsters, setMonsters] = useState<CombinedMonster[]>([]);
  const [savedEncounters, setSavedEncounters] = useState<SavedEncounter[]>([]);
  const [roster, setRoster] = useState<EncounterRosterItem[]>([]);
  const [name, setName] = useState('New Encounter');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [simulationRunning, setSimulationRunning] = useState(false);
  const [simulationProgress, setSimulationProgress] = useState(0);
  const [simulationResult, setSimulationResult] = useState<EncounterSimulationWorkerResult | null>(null);
  const [simulationTab, setSimulationTab] = useState<'party' | 'enemy'>('party');
  const [simulationGaps, setSimulationGaps] = useState<string[]>([]);
  const [simulationIterations, setSimulationIterations] = useState(250);
  const simulationJobRef = useRef<EncounterSimulationJobHandle | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!party?.id) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setError(null);
        const [loadedMonsters, loadedSavedEncounters] = await Promise.all([
          monsterService.loadAllMonsters(true),
          listSavedEncounters(party.id),
        ]);
        if (!cancelled) {
          setMonsters(loadedMonsters);
          setSavedEncounters(loadedSavedEncounters);
        }
      } catch (err) {
        logger.error('Failed to load encounter builder data:', err);
        if (!cancelled) setError('Failed to load encounter builder data.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [party?.id]);

  const partyAverageLevel = useMemo(() => averagePartyLevel(party?.members ?? []), [party?.members]);

  const totalThreat = useMemo(() => roster.reduce((sum, item) => (
    sum + getMonsterThreatLevel(item.monster) * item.quantity
  ), 0), [roster]);

  const difficultySnapshot: EncounterDifficultySnapshot = useMemo(() => ({
    version: 1,
    label: roster.length === 0 ? 'Draft' : totalThreat > partyAverageLevel * Math.max(1, party?.members.length ?? 0) * 10 ? 'Dangerous' : 'Manageable',
    totalThreat,
    partySize: party?.members.length ?? 0,
    averagePartyLevel: partyAverageLevel,
    calculatedAt: new Date().toISOString(),
  }), [party?.members.length, partyAverageLevel, roster.length, totalThreat]);

  const filteredMonsters = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return monsters.slice(0, 30);
    return monsters.filter((monster) => (
      monster.name.toLowerCase().includes(term) ||
      monster.type.some((type) => type.toLowerCase().includes(term)) ||
      monster._rank.toLowerCase().includes(term)
    )).slice(0, 30);
  }, [monsters, search]);

  const addMonster = (monster: CombinedMonster) => {
    const key = monsterKey(monster);
    setRoster((current) => {
      const existing = current.find((item) => item.key === key);
      if (existing) {
        return current.map((item) => item.key === key ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...current, { key, monster, quantity: 1 }];
    });
    setSuccess(null);
  };

  const changeQuantity = (key: string, delta: number) => {
    setRoster((current) => current.flatMap((item) => {
      if (item.key !== key) return [item];
      const nextQuantity = item.quantity + delta;
      return nextQuantity > 0 ? [{ ...item, quantity: nextQuantity }] : [];
    }));
  };

  const loadSavedEncounter = (encounter: SavedEncounter) => {
    const nextRoster = encounter.participantTemplates.flatMap((template) => {
      const monster = findMonsterForTemplate(template, monsters);
      if (!monster || template.kind === 'partyCharacter') return [];
      return [{ key: monsterKey(monster), monster, quantity: template.quantity }];
    });
    setName(encounter.name);
    setRoster(nextRoster);
    setSuccess(`Loaded ${encounter.name}.`);
  };

  const handleSave = async () => {
    if (!party?.id || roster.length === 0) return;
    try {
      setSaving(true);
      setError(null);
      const saved = await createSavedEncounter(party.id, {
        name: name.trim() || 'New Encounter',
        participantTemplates: roster.map(buildTemplate),
        difficultySnapshot,
      });
      setSavedEncounters((current) => [saved, ...current.filter((encounter) => encounter.id !== saved.id)]);
      setSuccess('Encounter saved.');
    } catch (err) {
      logger.error('Failed to save encounter:', err);
      setError('Failed to save encounter.');
    } finally {
      setSaving(false);
    }
  };

  const handleRunSimulation = async () => {
    if (!party?.id || roster.length === 0) return;
    try {
      setSimulationRunning(true);
      setSimulationProgress(0);
      setSimulationResult(null);
      setSimulationGaps([]);
      setError(null);
      const inputs = await loadEncounterSimulationInputs({
        party,
        roster: roster.map(({ monster, quantity }) => ({ monster, quantity })),
      });
      const normalized = normalizeParticipants(inputs);
      setSimulationGaps(normalized.capabilityGaps.map((gap) => gap.message));
      const handle = runEncounterSimulation({
        request: {
          participants: normalized.participants,
          iterations: simulationIterations,
          maxRounds: 20,
          seed: Date.now(),
        },
        onProgress: (progress) => {
          setSimulationProgress(Math.round((progress.completedIterations / progress.totalIterations) * 100));
        },
      });
      simulationJobRef.current = handle;
      const result = await handle.result;
      setSimulationResult(result);
      if (result.cancelled) {
        setSimulationProgress(0);
      } else {
        setSimulationProgress(100);
      }
    } catch (err) {
      logger.error('Failed to run encounter simulation:', err);
      setError('Failed to run encounter simulation.');
    } finally {
      simulationJobRef.current = null;
      setSimulationRunning(false);
    }
  };

  const handleCancelSimulation = () => {
    simulationJobRef.current?.cancel();
    simulationJobRef.current = null;
    setSimulationRunning(false);
  };

  const displayedSimulationParticipants = simulationResult?.participants.filter((participant) => participant.team === simulationTab) ?? [];

  if (isLoadingParty || loading) {
    return (
      <Box sx={{ minHeight: 360, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
        <CircularProgress size={24} />
        <Typography>Loading encounter builder...</Typography>
      </Box>
    );
  }

  if (!party?.id) {
    return <Alert severity="info">Select or create an API-backed party before saving encounters.</Alert>;
  }

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '280px minmax(0, 1fr) 340px' }, gap: 2 }}>
      <Paper elevation={1} sx={{ p: 2, borderRadius: 1 }}>
        <Typography variant="h6" component="h2" gutterBottom>Saved</Typography>
        {savedEncounters.length === 0 ? (
          <Typography variant="body2" color="text.secondary">No saved encounters yet.</Typography>
        ) : (
          <List dense>
            {savedEncounters.map((encounter) => (
              <ListItem key={encounter.id} disablePadding>
                <Button fullWidth onClick={() => loadSavedEncounter(encounter)} sx={{ justifyContent: 'flex-start' }}>
                  {encounter.name}
                </Button>
              </ListItem>
            ))}
          </List>
        )}
      </Paper>

      <Paper elevation={1} sx={{ p: 2, borderRadius: 1 }}>
        <Stack spacing={2}>
          <Box>
            <Typography variant="h5" component="h2">Encounter Builder</Typography>
            <Typography variant="body2" color="text.secondary">{party.name}</Typography>
          </Box>
          {error && <Alert severity="error">{error}</Alert>}
          {success && <Alert severity="success" onClose={() => setSuccess(null)}>{success}</Alert>}
          <TextField label="Encounter name" value={name} onChange={(event) => setName(event.target.value)} size="small" />
          <TextField label="Search monsters" value={search} onChange={(event) => setSearch(event.target.value)} size="small" />
          <List dense sx={{ maxHeight: 420, overflow: 'auto' }}>
            {filteredMonsters.map((monster) => (
              <ListItem
                key={monsterKey(monster)}
                secondaryAction={(
                  <Button startIcon={<AddIcon />} onClick={() => addMonster(monster)} aria-label={`Add ${monster.name}`}>
                    Add
                  </Button>
                )}
              >
                <ListItemText
                  primary={<Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}><span>{monster.name}</span><Chip label={monster._rank} size="small" /></Stack>}
                  secondary={`${monster.type.join(', ')} • Threat ${getMonsterThreatLevel(monster)}`}
                />
              </ListItem>
            ))}
          </List>
        </Stack>
      </Paper>

      <Paper elevation={1} sx={{ p: 2, borderRadius: 1 }}>
        <Stack spacing={2}>
          <Box>
            <Typography variant="h6" component="h2">Draft Roster</Typography>
            <Typography variant="body2" color="text.secondary">Party average level: {partyAverageLevel}</Typography>
          </Box>
          <Divider />
          {roster.length === 0 ? (
            <Typography variant="body2" color="text.secondary">Add monsters from the bestiary to build an encounter.</Typography>
          ) : (
            <List dense>
              {roster.map((item) => (
                <ListItem
                  key={item.key}
                  data-testid={`encounter-roster-row-${slug(item.monster.name)}`}
                  secondaryAction={(
                    <Stack direction="row" spacing={0.5}>
                      <IconButton aria-label={`Decrease ${item.monster.name} quantity`} onClick={() => changeQuantity(item.key, -1)}><RemoveIcon /></IconButton>
                      <IconButton aria-label={`Increase ${item.monster.name} quantity`} onClick={() => changeQuantity(item.key, 1)}><AddIcon /></IconButton>
                      <IconButton aria-label={`Remove ${item.monster.name}`} onClick={() => changeQuantity(item.key, -item.quantity)}><DeleteIcon /></IconButton>
                    </Stack>
                  )}
                >
                  <ListItemText primary={item.monster.name} secondary={`Quantity: ${item.quantity} • Threat ${getMonsterThreatLevel(item.monster) * item.quantity}`} />
                </ListItem>
              ))}
            </List>
          )}
          <Alert severity="info">
            Total threat: {totalThreat} • {difficultySnapshot.label}
          </Alert>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button variant="contained" startIcon={<SaveIcon />} onClick={handleSave} disabled={saving || roster.length === 0}>
              Save
            </Button>
            <Button variant="outlined" startIcon={<PlayArrowIcon />} disabled={roster.length === 0} onClick={() => onStartCombat?.(roster.map(({ monster, quantity }) => ({ monster, quantity })))}>
              Start Combat
            </Button>
          </Stack>
          <Divider />
          <Box>
            <Typography variant="h6" component="h2" gutterBottom>Simulator</Typography>
            <Stack spacing={1}>
              <TextField
                label="Simulation iterations"
                type="number"
                size="small"
                value={simulationIterations}
                onChange={(event) => setSimulationIterations(Math.max(1, Number(event.target.value) || 1))}
                slotProps={{ htmlInput: { min: 1, max: 5000 } }}
              />
              <Box
                role="progressbar"
                aria-label="Simulation progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={simulationProgress}
                sx={{ height: 8, borderRadius: 1, bgcolor: 'divider', overflow: 'hidden' }}
              >
                <Box sx={{ height: '100%', width: `${simulationProgress}%`, bgcolor: 'primary.main' }} />
              </Box>
              <Box>
                <Button variant="outlined" onClick={handleRunSimulation} disabled={simulationRunning || roster.length === 0}>
                  {simulationRunning ? `Simulating ${simulationProgress}%` : 'Run Simulation'}
                </Button>
                {simulationRunning && (
                  <Button variant="text" color="warning" onClick={handleCancelSimulation} sx={{ ml: 1 }}>
                    Cancel
                  </Button>
                )}
              </Box>
            </Stack>
            {simulationGaps.length > 0 && (
              <Alert severity="warning" sx={{ mt: 1 }}>
                {simulationGaps[0]}
              </Alert>
            )}
            {simulationResult && (
              <Stack spacing={1} sx={{ mt: 2 }}>
                {simulationResult.performance.cancelled && (
                  <Alert severity="info">Simulation cancelled with partial results.</Alert>
                )}
                <Typography variant="body2">Party win rate: {Math.round(simulationResult.summary.partyWinRate * 100)}%</Typography>
                <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
                  <Chip size="small" label={`${simulationResult.summary.trials} trials in ${formatSeconds(simulationResult.performance.elapsedMs)}`} />
                  <Chip size="small" label={formatRate(simulationResult.performance.trialsPerSecond)} />
                  <Chip size="small" label={`${simulationResult.performance.workerCount} workers`} />
                  {simulationResult.performance.partial && <Chip size="small" color="warning" label="Partial" />}
                </Stack>
                <Tabs value={simulationTab} onChange={(_event, value: 'party' | 'enemy') => setSimulationTab(value)} aria-label="Simulation result teams">
                  <Tab label="Party" value="party" />
                  <Tab label="Enemy" value="enemy" />
                </Tabs>
                <Box aria-label="Survival chart">
                  <Typography variant="caption">Survival chart</Typography>
                  <BarChart
                    height={180}
                    xAxis={[{ scaleType: 'band', data: displayedSimulationParticipants.map((participant) => participant.name) }]}
                    series={[{ data: displayedSimulationParticipants.map((participant) => Math.round(participant.survivalRate * 100)), label: 'Survival %' }]}
                    margin={{ top: 20, bottom: 40, left: 40, right: 10 }}
                  />
                </Box>
                <List dense aria-label={`Simulation ${simulationTab} results`}>
                  {displayedSimulationParticipants.map((participant) => (
                    <ListItem key={participant.id} disablePadding>
                      <ListItemText primary={participant.name} secondary={`Survival: ${Math.round(participant.survivalRate * 100)}%`} />
                    </ListItem>
                  ))}
                </List>
              </Stack>
            )}
          </Box>
        </Stack>
      </Paper>
    </Box>
  );
};

export default EncounterBuilderSubPage;