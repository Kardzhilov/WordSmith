import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  Divider,
  FormControl,
  IconButton,
  InputLabel,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Paper,
  Select,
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
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import type {
  EncounterDifficultySnapshot,
  EncounterParticipantTemplate,
  EncounterTeam,
  GmEncounter,
} from '@wordsmith/shared';
import { DEFAULT_PLAYER_TEAM_ID, ENEMIES_TEAM_ID } from '@wordsmith/shared';
import { useParty } from '../contexts/PartyContext';
import PartyMemberSelectionDialog from './PartyMemberSelectionDialog';
import { CombinedMonster, monsterService } from '../../services/monsterService';
import {
  createGmEncounter,
  deleteGmEncounter,
  listGmEncounters,
} from '../../services/gmEncounterService';
import { loadSimulationInputsForCombatants } from '../../services/encounterSimulationInputService';
import { runEncounterSimulation } from '../../services/encounterSimulationWorkerPool';
import type { EncounterSimulationJobHandle, EncounterSimulationWorkerResult } from '../../services/encounterSimulationWorkerPool';
import { normalizeParticipants } from '../../logic/encounterSimulator/normalizeParticipants';
import {
  addTeam as addTeamToDraft,
  createEncounterDraft,
  removeCombatant,
  removeTeam,
  setCombatantTeam,
  upsertCombatant,
  type EncounterCombatant,
  type EncounterDraft,
} from '../../logic/encounterBuilder/combatantModel';
import { buildParticipantTemplate } from '../../logic/encounterBuilder/encounterTemplates';
import { getMonsterThreatLevel } from '../../types/Monster';
import type { SharedStats } from '../../types/SharedStats';
import type { StartCombatParticipant } from '../../types/Combat';
import type { PartyMember } from '../../types/Party';
import logger from '../../utils/logger';

interface EncounterBuilderSubPageProps {
  onStartCombat?: (participants: StartCombatParticipant[]) => void;
}

type MonsterCombatant = Extract<EncounterCombatant, { kind: 'monster' }>;

const monsterKey = (monster: CombinedMonster): string => (
  '_customMonsterId' in monster
    ? `custom-${monster._customMonsterId}`
    : `static-${monster._rank}-${monster.name}-${monster._sourceFile}`
);

const slug = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const teamLabelFor = (teams: EncounterTeam[], teamId: string): string => (
  teams.find((team) => team.id === teamId)?.label ?? teamId
);

const formatSeconds = (elapsedMs: number): string => `${(elapsedMs / 1000).toFixed(1)}s`;

const formatRate = (trialsPerSecond: number): string => `${Math.round(trialsPerSecond)} trials/sec`;

const averagePartyLevel = (members: Array<{ level?: number }>): number => {
  if (members.length === 0) return 0;
  const total = members.reduce((sum, member) => sum + (member.level ?? 0), 0);
  return Math.round((total / members.length) * 10) / 10;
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
  const [savedEncounters, setSavedEncounters] = useState<GmEncounter[]>([]);
  const [draft, setDraft] = useState<EncounterDraft>(() => createEncounterDraft());
  const [name, setName] = useState('New Encounter');
  const [search, setSearch] = useState('');
  const [newTeamLabel, setNewTeamLabel] = useState('');
  const [memberDialogOpen, setMemberDialogOpen] = useState(false);
  const [addTab, setAddTab] = useState<'enemies' | 'party'>('enemies');
  const [savedExpanded, setSavedExpanded] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [simulationRunning, setSimulationRunning] = useState(false);
  const [simulationProgress, setSimulationProgress] = useState(0);
  const [simulationResult, setSimulationResult] = useState<EncounterSimulationWorkerResult | null>(null);
  const [simulationTab, setSimulationTab] = useState<string>('');
  const [simulationGaps, setSimulationGaps] = useState<string[]>([]);
  const [simulationIterations, setSimulationIterations] = useState(250);
  const simulationJobRef = useRef<EncounterSimulationJobHandle | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const [loadedMonsters, loadedSavedEncounters] = await Promise.all([
          monsterService.loadAllMonsters(true),
          listGmEncounters(),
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
  }, []);

  const combatants = draft.combatants;
  const monsterCombatants = useMemo(
    () => combatants.filter((c): c is MonsterCombatant => c.kind === 'monster'),
    [combatants],
  );

  const partyAverageLevel = useMemo(() => averagePartyLevel(party?.members ?? []), [party?.members]);

  const totalThreat = useMemo(() => monsterCombatants.reduce((sum, c) => (
    sum + getMonsterThreatLevel(c.monster) * c.quantity
  ), 0), [monsterCombatants]);

  const characterCount = combatants.length - monsterCombatants.length;
  const difficultySnapshot: EncounterDifficultySnapshot = useMemo(() => ({
    version: 1,
    label: combatants.length === 0
      ? 'Draft'
      : totalThreat > Math.max(1, characterCount) * partyAverageLevel * 10 ? 'Dangerous' : 'Manageable',
    totalThreat,
    partySize: characterCount,
    averagePartyLevel: partyAverageLevel,
    calculatedAt: new Date().toISOString(),
  }), [characterCount, combatants.length, partyAverageLevel, totalThreat]);

  const filteredMonsters = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return monsters.slice(0, 30);
    return monsters.filter((monster) => (
      monster.name.toLowerCase().includes(term) ||
      monster.type.some((type) => type.toLowerCase().includes(term)) ||
      monster._rank.toLowerCase().includes(term)
    )).slice(0, 30);
  }, [monsters, search]);

  const updateDraft = (fn: (current: EncounterDraft) => EncounterDraft) => {
    setError(null);
    setSuccess(null);
    setDraft((current) => {
      try {
        return fn(current);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Invalid encounter operation.');
        return current;
      }
    });
  };

  const addMonster = (monster: CombinedMonster) => {
    const id = monsterKey(monster);
    updateDraft((current) => {
      const existing = current.combatants.find((c) => c.id === id);
      if (existing && existing.kind === 'monster') {
        return upsertCombatant(current, { ...existing, quantity: existing.quantity + 1 });
      }
      return upsertCombatant(current, { id, kind: 'monster', team: ENEMIES_TEAM_ID, name: monster.name, quantity: 1, monster });
    });
  };

  const addCharacter = (member: { id: string; name: string; linkedStats?: SharedStats | null }) => {
    if (!party?.id) return;
    updateDraft((current) => upsertCombatant(current, {
      id: `character-${member.id}`,
      kind: 'character',
      team: DEFAULT_PLAYER_TEAM_ID,
      name: member.name,
      characterId: member.id,
      partyId: party.id,
      linkedStats: member.linkedStats ?? null,
    }));
  };

  const handleDialogMembers = (members: PartyMember[]) => {
    members.forEach((member) => addCharacter({ id: member.id, name: member.name, linkedStats: member.linkedStats }));
    setMemberDialogOpen(false);
  };

  const changeMonsterQuantity = (id: string, delta: number) => {
    updateDraft((current) => {
      const c = current.combatants.find((x) => x.id === id);
      if (!c || c.kind !== 'monster') return current;
      const nextQuantity = c.quantity + delta;
      return nextQuantity > 0 ? upsertCombatant(current, { ...c, quantity: nextQuantity }) : removeCombatant(current, id);
    });
  };

  const handleRemoveCombatant = (id: string) => updateDraft((current) => removeCombatant(current, id));
  const handleAssignTeam = (id: string, teamId: string) => updateDraft((current) => setCombatantTeam(current, id, teamId));

  const handleStartCombat = () => {
    if (combatants.length === 0) return;
    const payload: StartCombatParticipant[] = combatants.map((combatant) => {
      const teamLabel = teamLabelFor(draft.teams, combatant.team);
      if (combatant.kind === 'monster') {
        return { kind: 'monster', team: combatant.team, teamLabel, monster: combatant.monster, quantity: combatant.quantity };
      }
      return {
        kind: 'character',
        team: combatant.team,
        teamLabel,
        characterId: combatant.characterId,
        name: combatant.name,
        linkedStats: combatant.linkedStats ?? null,
      };
    });
    onStartCombat?.(payload);
  };
  const handleAddTeam = () => {
    const label = newTeamLabel.trim();
    if (!label) return;
    updateDraft((current) => addTeamToDraft(current, label));
    setNewTeamLabel('');
  };
  const handleRemoveTeam = (teamId: string) => updateDraft((current) => removeTeam(current, teamId));

  const loadSavedEncounter = (encounter: GmEncounter) => {
    const teams = encounter.teams.length > 0 ? encounter.teams : createEncounterDraft().teams;
    const nextCombatants = encounter.participantTemplates.flatMap<EncounterCombatant>((template) => {
      if (template.kind === 'partyCharacter') {
        return [{
          id: `character-${template.characterId}`,
          kind: 'character',
          team: template.team ?? DEFAULT_PLAYER_TEAM_ID,
          name: template.nameSnapshot,
          characterId: template.characterId,
          partyId: template.partyId ?? party?.id ?? '',
        }];
      }
      const monster = findMonsterForTemplate(template, monsters);
      if (!monster) return [];
      return [{
        id: monsterKey(monster),
        kind: 'monster',
        team: template.team ?? ENEMIES_TEAM_ID,
        name: monster.name,
        quantity: template.quantity,
        monster,
      }];
    });
    setName(encounter.name);
    setDraft({ teams, combatants: nextCombatants });
    setSuccess(`Loaded ${encounter.name}.`);
  };

  const handleDeleteSavedEncounter = async (encounter: GmEncounter) => {
    const previous = savedEncounters;
    setSavedEncounters((current) => current.filter((item) => item.id !== encounter.id));
    try {
      await deleteGmEncounter(encounter.id);
      setSuccess(`Deleted ${encounter.name}.`);
    } catch (err) {
      logger.error('Failed to delete encounter:', err);
      setSavedEncounters(previous);
      setError('Failed to delete encounter.');
    }
  };

  const handleSave = async () => {
    if (combatants.length === 0) return;
    try {
      setSaving(true);
      setError(null);
      const saved = await createGmEncounter({
        name: name.trim() || 'New Encounter',
        teams: draft.teams,
        participantTemplates: combatants.map(buildParticipantTemplate),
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
    if (combatants.length === 0) return;
    try {
      setSimulationRunning(true);
      setSimulationProgress(0);
      setSimulationResult(null);
      setSimulationGaps([]);
      setError(null);
      const inputs = await loadSimulationInputsForCombatants({ combatants });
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

  const resultTeams = useMemo(() => {
    const ids: string[] = [];
    for (const participant of simulationResult?.participants ?? []) {
      if (!ids.includes(participant.team)) ids.push(participant.team);
    }
    return ids;
  }, [simulationResult]);
  const activeTeam = simulationTab && resultTeams.includes(simulationTab) ? simulationTab : (resultTeams[0] ?? '');
  const displayedSimulationParticipants = simulationResult?.participants.filter((participant) => participant.team === activeTeam) ?? [];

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
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6" component="h2">Saved ({savedEncounters.length})</Typography>
          <IconButton
            size="small"
            onClick={() => setSavedExpanded((value) => !value)}
            aria-label={savedExpanded ? 'Collapse saved encounters' : 'Expand saved encounters'}
            aria-expanded={savedExpanded}
          >
            {savedExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          </IconButton>
        </Box>
        <Collapse in={savedExpanded} unmountOnExit>
          {savedEncounters.length === 0 ? (
            <Typography variant="body2" color="text.secondary">No saved encounters yet.</Typography>
          ) : (
            <List dense>
              {savedEncounters.map((encounter) => (
                <ListItem
                  key={encounter.id}
                  disablePadding
                  secondaryAction={(
                    <IconButton
                      edge="end"
                      size="small"
                      color="error"
                      aria-label={`Delete ${encounter.name}`}
                      onClick={() => handleDeleteSavedEncounter(encounter)}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  )}
                >
                  <Button fullWidth onClick={() => loadSavedEncounter(encounter)} sx={{ justifyContent: 'flex-start', pr: 5 }}>
                    {encounter.name}
                  </Button>
                </ListItem>
              ))}
            </List>
          )}
        </Collapse>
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
          <Tabs
            value={addTab}
            onChange={(_event, value) => setAddTab(value as 'enemies' | 'party')}
            variant="fullWidth"
            aria-label="Add to encounter"
          >
            <Tab label="Enemies" value="enemies" />
            <Tab label="Party members" value="party" />
          </Tabs>
          {addTab === 'enemies' ? (
            <>
              <TextField label="Search combatants" value={search} onChange={(event) => setSearch(event.target.value)} size="small" />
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
            </>
          ) : (
            <>
              <List dense>
                {(party.members ?? []).map((member) => (
                  <ListItem
                    key={member.id}
                    secondaryAction={(
                      <Button startIcon={<AddIcon />} onClick={() => addCharacter(member)} aria-label={`Add ${member.name}`}>
                        Add
                      </Button>
                    )}
                  >
                    <ListItemText primary={member.name} secondary={`Level ${member.level ?? '?'}`} />
                  </ListItem>
                ))}
              </List>
              <Button startIcon={<AddIcon />} onClick={() => setMemberDialogOpen(true)}>Add from other parties</Button>
            </>
          )}
          <Divider />
          <Box>
            <Typography variant="subtitle2" gutterBottom>Teams</Typography>
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
              {draft.teams.map((team) => (
                <Chip
                  key={team.id}
                  label={team.label}
                  size="small"
                  onDelete={team.id === ENEMIES_TEAM_ID ? undefined : () => handleRemoveTeam(team.id)}
                />
              ))}
            </Stack>
            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <TextField label="New team" size="small" value={newTeamLabel} onChange={(event) => setNewTeamLabel(event.target.value)} />
              <Button startIcon={<AddIcon />} onClick={handleAddTeam}>Add team</Button>
            </Stack>
          </Box>
        </Stack>
      </Paper>

      <Paper elevation={1} sx={{ p: 2, borderRadius: 1 }}>
        <Stack spacing={2}>
          <Box>
            <Typography variant="h6" component="h2">Draft Roster</Typography>
            <Typography variant="body2" color="text.secondary">Party average level: {partyAverageLevel}</Typography>
          </Box>
          <Divider />
          {combatants.length === 0 ? (
            <Typography variant="body2" color="text.secondary">Add combatants and party members, then assign them to teams.</Typography>
          ) : (
            <Stack spacing={1}>
              {combatants.map((combatant) => (
                <Box
                  key={combatant.id}
                  data-testid={`encounter-combatant-row-${slug(combatant.name)}`}
                  sx={{ p: 1, borderRadius: 1, border: '1px solid', borderColor: 'divider' }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="subtitle2" noWrap title={combatant.name}>{combatant.name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {combatant.kind === 'monster'
                          ? `Threat ${getMonsterThreatLevel(combatant.monster) * combatant.quantity} • Qty ${combatant.quantity}`
                          : `Character • ${teamLabelFor(draft.teams, combatant.team)}`}
                      </Typography>
                    </Box>
                    <IconButton size="small" color="error" aria-label={`Remove ${combatant.name}`} onClick={() => handleRemoveCombatant(combatant.id)}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1, flexWrap: 'wrap' }}>
                    <FormControl size="small" sx={{ flex: 1, minWidth: 132 }}>
                      <InputLabel id={`team-label-${combatant.id}`}>Team</InputLabel>
                      <Select
                        labelId={`team-label-${combatant.id}`}
                        label="Team"
                        value={combatant.team}
                        onChange={(event) => handleAssignTeam(combatant.id, String(event.target.value))}
                        inputProps={{ 'aria-label': `${combatant.name} team` }}
                      >
                        {draft.teams.map((team) => (
                          <MenuItem key={team.id} value={team.id}>{team.label}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    {combatant.kind === 'monster' && (
                      <Box sx={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                        <IconButton size="small" aria-label={`Decrease ${combatant.name} quantity`} onClick={() => changeMonsterQuantity(combatant.id, -1)}>
                          <RemoveIcon fontSize="small" />
                        </IconButton>
                        <Typography variant="body2" sx={{ minWidth: 18, textAlign: 'center' }}>{combatant.quantity}</Typography>
                        <IconButton size="small" aria-label={`Increase ${combatant.name} quantity`} onClick={() => changeMonsterQuantity(combatant.id, 1)}>
                          <AddIcon fontSize="small" />
                        </IconButton>
                      </Box>
                    )}
                  </Box>
                </Box>
              ))}
            </Stack>
          )}
          <Alert severity="info">
            Total threat: {totalThreat} • {difficultySnapshot.label}
          </Alert>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button variant="contained" startIcon={<SaveIcon />} onClick={handleSave} disabled={saving || combatants.length === 0}>
              Save
            </Button>
            <Button variant="outlined" startIcon={<PlayArrowIcon />} disabled={combatants.length === 0} onClick={handleStartCombat}>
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
                <Button variant="outlined" onClick={handleRunSimulation} disabled={simulationRunning || combatants.length === 0}>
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
                {simulationResult.summary.teamWinRates.map((teamWinRate) => (
                  <Typography key={teamWinRate.teamId} variant="body2">{teamLabelFor(draft.teams, teamWinRate.teamId)} win rate: {Math.round(teamWinRate.winRate * 100)}%</Typography>
                ))}
                <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
                  <Chip size="small" label={`${simulationResult.summary.trials} trials in ${formatSeconds(simulationResult.performance.elapsedMs)}`} />
                  <Chip size="small" label={formatRate(simulationResult.performance.trialsPerSecond)} />
                  <Chip size="small" label={`${simulationResult.performance.workerCount} workers`} />
                  {simulationResult.performance.partial && <Chip size="small" color="warning" label="Partial" />}
                </Stack>
                <Tabs value={activeTeam} onChange={(_event, value: string) => setSimulationTab(value)} aria-label="Simulation result teams">
                  {resultTeams.map((teamId) => (
                    <Tab key={teamId} label={teamLabelFor(draft.teams, teamId)} value={teamId} />
                  ))}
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
                <List dense aria-label={`Simulation ${activeTeam} results`}>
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

      {memberDialogOpen && (
        <PartyMemberSelectionDialog
          open
          onClose={() => setMemberDialogOpen(false)}
          onAddMembers={handleDialogMembers}
        />
      )}
    </Box>
  );
};

export default EncounterBuilderSubPage;