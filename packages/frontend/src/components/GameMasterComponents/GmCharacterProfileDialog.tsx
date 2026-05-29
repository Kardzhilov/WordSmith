import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { TbChevronDown, TbCheck, TbX } from 'react-icons/tb';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { CharacterReviewRequest, ReviewItemType } from '@wordsmith/shared';
import { apiRequest } from '../../services/apiClient';
import logger from '../../utils/logger';
import speciesDataJson from '../../data/speciesStartStats.json';
import { actionsForStamina } from '../../logic/combat/actionCount';
import { getAbilityOptionById, getComponentsForDisplay } from '../CharacterComponents/SpecialCombatAbilities/utils/abilityUtils';

interface GmCharacterProfile {
  id: string;
  name: string;
  species?: string;
  level?: number;
  xp?: number;
  growth?: number;
  age?: number;
  currentHealth?: number;
  maxHealth?: number;
  currentStamina?: number;
  maxStamina?: number;
  defense?: number;
  regenerationRate?: number;
  speed?: number;
  shield?: boolean;
  words?: string[];
  wordsNum?: number;
  credits?: number;
  channelingStone?: string | null;
  learnedSkills?: unknown;
  inventory?: unknown;
  specialCombatAbilities?: unknown;
  notes?: unknown;
  wordPresets?: unknown;
  modifiers?: unknown;
}

interface GmCharacterProfileDialogProps {
  characterId: string | null;
  open: boolean;
  onClose: () => void;
}

type InventoryItem = {
  id?: string;
  name?: string;
  quantity?: number;
  description?: string;
  weight?: number;
  carrying?: boolean;
  worn?: boolean;
  armor?: unknown;
  shield?: unknown;
  weapon?: unknown;
  channelingStone?: unknown;
  [k: string]: unknown;
};

type LearnedSkillItem = { id?: string; name?: string; description?: string };
type AbilityItem = {
  id?: string;
  name?: string;
  description?: string;
  totalCost?: number;
  baseCost?: number;
  successChance?: number;
  damageBase?: string;
  damageType?: string;
  range?: string;
  areaOfEffect?: string;
  duration?: string;
  optionIds?: string[];
  componentIds?: string[];
  selectedWords?: string[];
  conditions?: string[];
  primaryCategory?: string;
  isFavoredAbility?: boolean;
  selectedFavoredRange?: string;
};
type WordPresetItem = { id?: string; name?: string; selectedWordIndices?: number[] };

type SortKey = 'equipped' | 'weight' | 'name';

const speciesData = speciesDataJson as Record<string, { inheritedSkills?: { name: string; description?: string }[] }>;

const reviewKey = (type: ReviewItemType, key: string | undefined): string | null =>
  key ? `${type}:${key}` : null;

const isItemEquipped = (it: InventoryItem): boolean => Boolean(it.worn);

function rowSx(highlighted: boolean) {
  return highlighted
    ? {
        borderLeft: '4px solid',
        borderColor: 'warning.main',
        pl: 1,
        backgroundColor: 'action.hover',
        borderRadius: 1,
      }
    : { pl: 1 };
}

function StatusChip({ review }: { review: CharacterReviewRequest | undefined }) {
  if (!review || review.status === 'APPROVED') return null;
  if (review.status === 'PENDING') {
    return <Chip size="small" color="warning" variant="outlined" label="Pending" />;
  }
  return <Chip size="small" color="error" label="Changes requested" />;
}

function ReviewNoteRow({ review }: { review: CharacterReviewRequest | undefined }) {
  if (!review) return null;
  if (review.status === 'PENDING' && review.playerNote) {
    return (
      <Alert severity="info" variant="outlined" sx={{ mt: 1 }}>
        <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block' }}>Player note</Typography>
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{review.playerNote}</Typography>
      </Alert>
    );
  }
  if (review.status === 'CHANGES_REQUESTED' && review.gmNote) {
    return (
      <Alert severity="warning" variant="outlined" sx={{ mt: 1 }}>
        <Typography variant="caption" sx={{ fontWeight: 'bold', display: 'block' }}>Your previous feedback</Typography>
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{review.gmNote}</Typography>
      </Alert>
    );
  }
  return null;
}

interface ReviewActionsProps {
  review: CharacterReviewRequest | undefined;
  onApprove: () => void;
  onRequestChanges: () => void;
}

function ReviewActions({ review, onApprove, onRequestChanges }: ReviewActionsProps) {
  if (!review) return null;
  return (
    <Stack direction="row" spacing={0.5}>
      <Tooltip title="Approve">
        <span>
          <IconButton
            size="small"
            color="success"
            onClick={onApprove}
            disabled={review.status === 'APPROVED'}
            aria-label="Approve change"
            data-testid={`approve-${review.id}`}
          >
            <TbCheck />
          </IconButton>
        </span>
      </Tooltip>
      <Tooltip title="Request changes">
        <IconButton
          size="small"
          color="error"
          onClick={onRequestChanges}
          aria-label="Request changes"
          data-testid={`request-changes-${review.id}`}
        >
          <TbX />
        </IconButton>
      </Tooltip>
    </Stack>
  );
}

const GmCharacterProfileDialog: React.FC<GmCharacterProfileDialogProps> = ({ characterId, open, onClose }) => {
  const [profile, setProfile] = useState<GmCharacterProfile | null>(null);
  const [reviews, setReviews] = useState<CharacterReviewRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('equipped');
  const [requestChangesFor, setRequestChangesFor] = useState<CharacterReviewRequest | null>(null);
  const [requestChangesNote, setRequestChangesNote] = useState('');
  const [requestChangesBusy, setRequestChangesBusy] = useState(false);

  const reviewIndex = useMemo(() => {
    const map = new Map<string, CharacterReviewRequest>();
    for (const r of reviews) map.set(`${r.itemType}:${r.itemKey}`, r);
    return map;
  }, [reviews]);

  const load = useCallback(async () => {
    if (!characterId) return;
    setLoading(true);
    setError(null);
    setProfile(null);
    setReviews([]);
    try {
      const [p, r] = await Promise.all([
        apiRequest<GmCharacterProfile>(`/gm/people/character-profile/${characterId}`),
        apiRequest<CharacterReviewRequest[]>(`/gm/people/character-review/${characterId}`),
      ]);
      setProfile(p ?? null);
      setReviews(Array.isArray(r) ? r : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, [characterId]);

  useEffect(() => {
    if (open && characterId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void load();
    } else if (!open) {
      setProfile(null);
      setReviews([]);
      setError(null);
    }
  }, [open, characterId, load]);

  const handleApprove = async (review: CharacterReviewRequest) => {
    try {
      const updated = await apiRequest<CharacterReviewRequest>(
        `/gm/people/character-review/${review.id}/approve`,
        { method: 'POST' },
      );
      setReviews(prev => prev.map(r => (r.id === updated.id ? updated : r)));
    } catch (err) {
      logger.error('Failed to approve review:', err);
    }
  };

  const handleRequestChangesSubmit = async () => {
    if (!requestChangesFor) return;
    const note = requestChangesNote.trim();
    if (!note) return;
    setRequestChangesBusy(true);
    try {
      const updated = await apiRequest<CharacterReviewRequest>(
        `/gm/people/character-review/${requestChangesFor.id}/request-changes`,
        { method: 'POST', body: { gmNote: note } },
      );
      setReviews(prev => prev.map(r => (r.id === updated.id ? updated : r)));
      setRequestChangesFor(null);
      setRequestChangesNote('');
    } catch (err) {
      logger.error('Failed to request changes:', err);
    } finally {
      setRequestChangesBusy(false);
    }
  };

  const lookupReview = (type: ReviewItemType, key: string | undefined) => {
    const k = reviewKey(type, key);
    return k ? reviewIndex.get(k) : undefined;
  };

  const renderBody = () => {
    if (loading) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      );
    }
    if (error) return <Alert severity="error">{error}</Alert>;
    if (!profile) return null;

    const p = profile;
    const abilities: AbilityItem[] = Array.isArray(p.specialCombatAbilities) ? (p.specialCombatAbilities as AbilityItem[]) : [];
    const presets: WordPresetItem[] = Array.isArray(p.wordPresets) ? (p.wordPresets as WordPresetItem[]) : [];
    const learned: LearnedSkillItem[] = Array.isArray(p.learnedSkills) ? (p.learnedSkills as LearnedSkillItem[]) : [];
    const inventory: InventoryItem[] = Array.isArray(p.inventory) ? (p.inventory as InventoryItem[]) : [];
    const notes = (p.notes && typeof p.notes === 'object') ? (p.notes as { appearance?: string; backstory?: string; other?: string }) : {};
    const inherited = (p.species && speciesData[p.species]?.inheritedSkills) || [];

    const sortedInventory = [...inventory].sort((a, b) => {
      if (sortKey === 'equipped') {
        const eq = Number(isItemEquipped(b)) - Number(isItemEquipped(a));
        if (eq !== 0) return eq;
        const w = (b.weight ?? 0) - (a.weight ?? 0);
        if (w !== 0) return w;
        return (a.name ?? '').localeCompare(b.name ?? '');
      }
      if (sortKey === 'weight') return (b.weight ?? 0) - (a.weight ?? 0);
      return (a.name ?? '').localeCompare(b.name ?? '');
    });

    const totalWeight = inventory.reduce((acc, it) => acc + (it.carrying !== false ? (it.weight ?? 0) : 0), 0);
    const equippedWeight = inventory
      .filter(isItemEquipped)
      .reduce((acc, it) => acc + (it.weight ?? 0), 0);

    const maxActions = actionsForStamina(p.maxStamina ?? 0);

    return (
      <Stack spacing={1}>
        {/* Stats */}
        <Accordion defaultExpanded disableGutters>
          <AccordionSummary expandIcon={<TbChevronDown />} aria-controls="gm-stats-panel">
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Stats</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {p.species && <Chip size="small" label={p.species} />}
              {p.level != null && <Chip size="small" label={`Lv ${p.level}`} />}
              {p.xp != null && <Chip size="small" label={`${p.xp} XP`} variant="outlined" />}
              {p.credits != null && p.credits > 0 && <Chip size="small" label={`${p.credits} credits`} color="success" variant="outlined" />}
              {p.channelingStone && <Chip size="small" label={`Stone: ${p.channelingStone}`} color="primary" variant="outlined" />}
              {p.currentHealth != null && (
                <Chip size="small" label={`HP ${p.currentHealth}/${p.maxHealth}`} color={p.currentHealth <= (p.maxHealth ?? 1) * 0.3 ? 'error' : 'default'} variant="outlined" />
              )}
              {p.currentStamina != null && (
                <Chip size="small" label={`STAM ${p.currentStamina}/${p.maxStamina}`} variant="outlined" data-testid="stam-chip" />
              )}
              {p.defense != null && <Chip size="small" label={`DEF ${p.defense}`} variant="outlined" />}
              {p.regenerationRate != null && <Chip size="small" label={`REGEN ${p.regenerationRate}`} variant="outlined" />}
              {p.speed != null && <Chip size="small" label={`SPD ${p.speed}`} variant="outlined" />}
              {p.shield && <Chip size="small" label="Shield" color="info" variant="outlined" />}
            </Box>
          </AccordionDetails>
        </Accordion>

        {/* Words */}
        <Accordion disableGutters>
          <AccordionSummary expandIcon={<TbChevronDown />}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
              Words ({(p.words?.length ?? 0)}/{p.wordsNum ?? p.words?.length ?? 0})
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {(p.words ?? []).filter(w => w && w.trim() !== '').map((w, i) => (
                <Chip key={i} size="small" label={w} color="primary" variant="outlined" />
              ))}
              {(!p.words || p.words.filter(w => w && w.trim() !== '').length === 0) && (
                <Typography variant="body2" color="text.secondary">No words recorded.</Typography>
              )}
            </Box>
          </AccordionDetails>
        </Accordion>

        {/* Notes */}
        <Accordion disableGutters>
          <AccordionSummary expandIcon={<TbChevronDown />}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Notes</Typography>
          </AccordionSummary>
          <AccordionDetails>
            {(['appearance', 'backstory', 'other'] as const).map(key => (
              <Accordion key={key} disableGutters sx={{ mb: 0.5 }}>
                <AccordionSummary expandIcon={<TbChevronDown />}>
                  <Typography variant="subtitle2" sx={{ textTransform: 'capitalize' }}>{key}</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  {notes[key] && notes[key]!.trim() !== '' ? (
                    <Box sx={{ '& p': { my: 0.5 } }} data-testid={`notes-${key}`}>
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{notes[key]!}</ReactMarkdown>
                    </Box>
                  ) : (
                    <Typography variant="body2" color="text.secondary">—</Typography>
                  )}
                </AccordionDetails>
              </Accordion>
            ))}
          </AccordionDetails>
        </Accordion>

        {/* Inventory */}
        <Accordion disableGutters>
          <AccordionSummary expandIcon={<TbChevronDown />}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
              Inventory ({inventory.length})
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 2, mb: 1 }}>
              <Typography variant="body2">Sort by:</Typography>
              <Select size="small" value={sortKey} onChange={e => setSortKey(e.target.value as SortKey)} data-testid="inventory-sort">
                <MenuItem value="equipped">Equipped first</MenuItem>
                <MenuItem value="weight">Weight (heaviest)</MenuItem>
                <MenuItem value="name">Name (A→Z)</MenuItem>
              </Select>
              <Box sx={{ flexGrow: 1 }} />
              <Typography variant="body2" color="text.secondary">
                Total: {totalWeight} · Equipped: {equippedWeight}
              </Typography>
            </Box>
            {sortedInventory.length === 0 ? (
              <Typography variant="body2" color="text.secondary">No items.</Typography>
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Name</TableCell>
                      <TableCell align="right">Qty</TableCell>
                      <TableCell align="right">Weight</TableCell>
                      <TableCell>Equipped</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {sortedInventory.map((it, i) => (
                      <TableRow key={it.id ?? `${it.name}-${i}`}>
                        <TableCell>{it.name ?? `Item ${i + 1}`}</TableCell>
                        <TableCell align="right">{it.quantity ?? 1}</TableCell>
                        <TableCell align="right">{it.weight ?? 0}</TableCell>
                        <TableCell>{isItemEquipped(it) ? <Chip size="small" label="Yes" color="info" /> : ''}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
            {Array.isArray((p as unknown as { creatures?: unknown }).creatures) && (p as unknown as { creatures: unknown[] }).creatures.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="subtitle2">Creatures</Typography>
                <List dense disablePadding>
                  {((p as unknown as { creatures: { name?: string; type?: string }[] }).creatures).map((c, i) => (
                    <ListItem key={i} disablePadding>
                      <ListItemText primary={c.name ?? `Creature ${i + 1}`} secondary={c.type} />
                    </ListItem>
                  ))}
                </List>
              </Box>
            )}
          </AccordionDetails>
        </Accordion>

        {/* Combat */}
        <Accordion disableGutters>
          <AccordionSummary expandIcon={<TbChevronDown />}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
              Combat ({abilities.length})
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }} data-testid="max-actions">
              Max actions at max stamina ({p.maxStamina ?? 0}): <strong>{maxActions}</strong>
            </Typography>
            <Divider sx={{ my: 1 }} />
            {abilities.length === 0 ? (
              <Typography variant="body2" color="text.secondary">No special combat abilities.</Typography>
            ) : (
              <Stack spacing={1.5}>
                {abilities.map((a, i) => {
                  const review = lookupReview('SPECIAL_COMBAT_ABILITY', a.id);
                  const level = p.level ?? 1;
                  const totalCost = a.totalCost ?? 0;
                  const hitMod = (level - totalCost) * 3;
                  const hitLabel = `${hitMod >= 0 ? '+' : ''}${hitMod}`;
                  const componentInfos = getComponentsForDisplay(a.componentIds ?? []);
                  const optionEntries = (a.optionIds ?? [])
                    .map(id => ({ id, option: getAbilityOptionById(id) }))
                    .filter(e => !!e.option);
                  return (
                    <Box key={a.id ?? i} sx={rowSx(Boolean(review && review.status !== 'APPROVED'))}>
                      <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{a.name ?? `Ability ${i + 1}`}</Typography>
                        <Chip size="small" label={`Hit ${hitLabel}`} variant="outlined" color={hitMod >= 0 ? 'success' : 'error'} />
                        {a.totalCost != null && <Chip size="small" label={`Cost ${a.totalCost}`} />}
                        {a.damageBase && <Chip size="small" label={`Damage ${a.damageBase}`} variant="outlined" />}
                        {a.damageType && a.damageType !== 'Normal' && <Chip size="small" label={a.damageType} color="warning" variant="outlined" />}
                        {a.range && <Chip size="small" label={`Range ${a.range}`} variant="outlined" />}
                        {a.areaOfEffect && <Chip size="small" label={`AoE ${a.areaOfEffect}`} variant="outlined" />}
                        {a.duration && <Chip size="small" label={`Duration ${a.duration}`} variant="outlined" />}
                        {a.isFavoredAbility && <Chip size="small" color="primary" label={a.selectedFavoredRange ? `Favored (${a.selectedFavoredRange})` : 'Favored'} />}
                        <StatusChip review={review} />
                        <Box sx={{ ml: 'auto' }}>
                          <ReviewActions
                            review={review}
                            onApprove={() => review && handleApprove(review)}
                            onRequestChanges={() => review && setRequestChangesFor(review)}
                          />
                        </Box>
                      </Box>
                      {a.description && (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{a.description}</Typography>
                      )}
                      {(componentInfos.damage.length > 0 || componentInfos.effect.length > 0 || componentInfos.movement.length > 0) && (
                        <Box sx={{ mt: 1 }}>
                          <Typography variant="caption" sx={{ fontWeight: 'bold' }}>Selected components</Typography>
                          <List dense disablePadding>
                            {([...componentInfos.damage, ...componentInfos.effect, ...componentInfos.movement]).map(c => (
                              <ListItem key={c.id} disablePadding sx={{ py: 0.1 }}>
                                <ListItemText
                                  primary={<>
                                    <strong>{c.name}</strong>
                                    {c.value ? <> ({c.value})</> : null}
                                    {' '}<Chip size="small" label={`+${c.cost}`} sx={{ height: 16, ml: 0.5 }} />
                                  </>}
                                  secondary={c.description}
                                />
                              </ListItem>
                            ))}
                          </List>
                        </Box>
                      )}
                      {optionEntries.length > 0 && (
                        <Box sx={{ mt: 1 }}>
                          <Typography variant="caption" sx={{ fontWeight: 'bold' }}>Selected options</Typography>
                          <List dense disablePadding>
                            {optionEntries.map(({ id, option }) => (
                              <ListItem key={id} disablePadding sx={{ py: 0.1 }}>
                                <ListItemText
                                  primary={<>
                                    <strong>{option!.name}</strong>
                                    {' '}<Chip size="small" label={`cost ${option!.cost}`} sx={{ height: 16, ml: 0.5 }} />
                                    {option!.toHitModifier !== 0 && (
                                      <Chip size="small" label={`to hit ${option!.toHitModifier > 0 ? '+' : ''}${option!.toHitModifier}`} sx={{ height: 16, ml: 0.5 }} color={option!.toHitModifier > 0 ? 'success' : 'error'} variant="outlined" />
                                    )}
                                    {option!.damageModifier !== 0 && (
                                      <Chip size="small" label={`dmg ${option!.damageModifier > 0 ? '+' : ''}${option!.damageModifier}`} sx={{ height: 16, ml: 0.5 }} variant="outlined" />
                                    )}
                                  </>}
                                  secondary={option!.description}
                                />
                              </ListItem>
                            ))}
                          </List>
                        </Box>
                      )}
                      {a.selectedWords && a.selectedWords.length > 0 && (
                        <Box sx={{ mt: 1 }}>
                          <Typography variant="caption" sx={{ fontWeight: 'bold', mr: 1 }}>Selected words:</Typography>
                          {a.selectedWords.map((w, j) => (
                            <Chip key={`${w}-${j}`} size="small" label={w} sx={{ mr: 0.5 }} />
                          ))}
                        </Box>
                      )}
                      <ReviewNoteRow review={review} />
                    </Box>
                  );
                })}
              </Stack>
            )}
          </AccordionDetails>
        </Accordion>

        {/* Skills */}
        <Accordion disableGutters>
          <AccordionSummary expandIcon={<TbChevronDown />}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
              Skills ({learned.length} skill{learned.length !== 1 ? 's' : ''}, {presets.length} preset{presets.length !== 1 ? 's' : ''})
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Inherited (from {p.species ?? '—'})</Typography>
            {inherited.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>None.</Typography>
            ) : (
              <List dense disablePadding sx={{ mb: 2 }}>
                {inherited.map((s, i) => (
                  <ListItem key={i} disablePadding sx={{ py: 0.25 }}>
                    <ListItemText primary={s.name} secondary={s.description} />
                  </ListItem>
                ))}
              </List>
            )}

            <Divider sx={{ my: 1 }} />
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Word Presets ({presets.length})</Typography>
            {presets.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>None.</Typography>
            ) : (
              <Stack spacing={1} sx={{ mb: 2 }}>
                {presets.map((preset, i) => {
                  const review = lookupReview('WORD_PRESET', preset.id);
                  const words = (preset.selectedWordIndices ?? [])
                    .map(idx => p.words?.[idx])
                    .filter((w): w is string => !!w && w.trim() !== '');
                  return (
                    <Box key={preset.id ?? i} sx={rowSx(Boolean(review && review.status !== 'APPROVED'))}>
                      <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{preset.name ?? `Preset ${i + 1}`}</Typography>
                        <Chip size="small" label={`${words.length} word${words.length !== 1 ? 's' : ''}`} />
                        <StatusChip review={review} />
                        <Box sx={{ ml: 'auto' }}>
                          <ReviewActions
                            review={review}
                            onApprove={() => review && handleApprove(review)}
                            onRequestChanges={() => review && setRequestChangesFor(review)}
                          />
                        </Box>
                      </Box>
                      <Typography variant="body2" color="text.secondary">
                        {words.length === 0 ? '(no words selected)' : words.join(', ')}
                      </Typography>
                      <ReviewNoteRow review={review} />
                    </Box>
                  );
                })}
              </Stack>
            )}

            <Divider sx={{ my: 1 }} />
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Learned ({learned.length})</Typography>
            {learned.length === 0 ? (
              <Typography variant="body2" color="text.secondary">None.</Typography>
            ) : (
              <Stack spacing={1.5}>
                {learned.map((s, i) => {
                  const review = lookupReview('LEARNED_SKILL', s.id);
                  return (
                    <Box key={s.id ?? i} sx={rowSx(Boolean(review && review.status !== 'APPROVED'))}>
                      <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{s.name ?? `Skill ${i + 1}`}</Typography>
                        <StatusChip review={review} />
                        <Box sx={{ ml: 'auto' }}>
                          <ReviewActions
                            review={review}
                            onApprove={() => review && handleApprove(review)}
                            onRequestChanges={() => review && setRequestChangesFor(review)}
                          />
                        </Box>
                      </Box>
                      {s.description && (
                        <Typography variant="body2" color="text.secondary">{s.description}</Typography>
                      )}
                      <ReviewNoteRow review={review} />
                    </Box>
                  );
                })}
              </Stack>
            )}
          </AccordionDetails>
        </Accordion>
      </Stack>
    );
  };

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
        <DialogTitle>{profile ? `${profile.name} — Full Profile` : 'Character Profile'}</DialogTitle>
        <DialogContent dividers>{renderBody()}</DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Close</Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={requestChangesFor !== null}
        onClose={() => { if (!requestChangesBusy) { setRequestChangesFor(null); setRequestChangesNote(''); } }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Request changes</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Tell the player what to change. They will see this on their character sheet.
          </Typography>
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            label="Note to player"
            value={requestChangesNote}
            onChange={e => setRequestChangesNote(e.target.value)}
            disabled={requestChangesBusy}
            slotProps={{ htmlInput: { maxLength: 2000, 'data-testid': 'gm-note-input' } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setRequestChangesFor(null); setRequestChangesNote(''); }} disabled={requestChangesBusy}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleRequestChangesSubmit}
            disabled={requestChangesBusy || requestChangesNote.trim() === ''}
            data-testid="gm-note-submit"
          >
            Send
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default GmCharacterProfileDialog;
