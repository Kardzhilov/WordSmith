import React, { useState, useCallback } from 'react';
import {
  Box,
  Typography,
  Paper,
  Collapse,
  Checkbox,
  FormControlLabel,
  Button,
  TextField,
  Chip,
  Tooltip,
  IconButton,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutlineOutlined';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import CasinoIcon from '@mui/icons-material/Casino';
import { Character, WordPreset } from '../../types/Character';
import type { DiceRollRequest, DiceRollResult } from '../../types/DiceRoll';
import DiceRollDialog from '../common/DiceRollDialog';
import DiceResultDialog from '../common/DiceResultDialog';
import ReviewBadge from '../common/ReviewBadge';
import RequestReviewButton from '../common/RequestReviewButton';
import ReviewNoteField from '../common/ReviewNoteField';
import { getReviewFor } from '../../logic/reviews';

/** Bonus multiplier per selected word. */
const WORD_BONUS_MULTIPLIER = 5;

interface WordPresetsProps {
  character: Character;
  setCharacter: React.Dispatch<React.SetStateAction<Character>>;
}

const WordPresets: React.FC<WordPresetsProps> = ({ character, setCharacter }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [rollRequest, setRollRequest] = useState<DiceRollRequest | null>(null);
  const [rollResult, setRollResult] = useState<DiceRollResult | null>(null);

  const toggleExpanded = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const presets: WordPreset[] = character.wordPresets ?? [];
  const words: string[] = character.words ?? [];

  // Only show non-empty words for selection
  const wordEntries = words
    .map((w, i) => ({ word: w, index: i }))
    .filter(e => e.word.trim() !== '');

  const updatePresets = useCallback(
    (updater: (prev: WordPreset[]) => WordPreset[]) => {
      setCharacter(prev => ({
        ...prev,
        wordPresets: updater(prev.wordPresets ?? []),
      }));
    },
    [setCharacter],
  );

  const handleAddPreset = () => {
    const name = newPresetName.trim();
    if (!name) return;
    const newId = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    updatePresets(prev => [...prev, { id: newId, name, selectedWordIndices: [] }]);
    setNewPresetName('');
    setIsAdding(false);
  };

  const handleDeletePreset = (index: number) => {
    updatePresets(prev => prev.filter((_, i) => i !== index));
  };

  const handleToggleWord = (presetIndex: number, wordIndex: number) => {
    updatePresets(prev =>
      prev.map((preset, i) => {
        if (i !== presetIndex) return preset;
        const selected = new Set(preset.selectedWordIndices);
        if (selected.has(wordIndex)) {
          selected.delete(wordIndex);
        } else {
          selected.add(wordIndex);
        }
        return { ...preset, selectedWordIndices: Array.from(selected) };
      }),
    );
  };

  const handleStartEdit = (index: number) => {
    setEditingIndex(index);
    setEditName(presets[index].name);
  };

  const handleConfirmEdit = () => {
    if (editingIndex === null) return;
    const name = editName.trim();
    if (!name) return;
    updatePresets(prev =>
      prev.map((preset, i) => (i === editingIndex ? { ...preset, name } : preset)),
    );
    setEditingIndex(null);
    setEditName('');
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
    setEditName('');
  };

  const getBonus = (preset: WordPreset): number => {
    // Only count indices that still reference a non-empty word
    const validCount = preset.selectedWordIndices.filter(
      idx => idx < words.length && words[idx].trim() !== '',
    ).length;
    return validCount * WORD_BONUS_MULTIPLIER;
  };

  if (wordEntries.length === 0) {
    return (
      <Paper elevation={2} sx={{ p: { xs: 2, sm: 3 }, mb: 4 }}>
        <Typography variant="h4" component="h2" gutterBottom sx={{ textAlign: 'center' }}>
          Word Presets
        </Typography>
        <Typography sx={{ textAlign: 'center', fontStyle: 'italic', color: 'text.secondary' }}>
          Your character has no words yet. Words are needed to create presets.
        </Typography>
      </Paper>
    );
  }

  return (
    <Paper elevation={2} sx={{ p: { xs: 2, sm: 3 }, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4" component="h2">
          Word Presets
        </Typography>
        {!isAdding && (
          <Button
            variant="contained"
            startIcon={<AddCircleOutlineIcon />}
            onClick={() => setIsAdding(true)}
            size="medium"
          >
            Add Preset
          </Button>
        )}
      </Box>

      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Create presets to quickly see your total bonus for common activities. Each selected word adds +{WORD_BONUS_MULTIPLIER} to the total.
      </Typography>

      {/* Add new preset form */}
      {isAdding && (
        <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
          <TextField
            label="Preset Name"
            value={newPresetName}
            onChange={e => setNewPresetName(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') handleAddPreset();
              if (e.key === 'Escape') setIsAdding(false);
            }}
            size="small"
            autoFocus
            sx={{ flexGrow: 1 }}
          />
          <Button variant="contained" onClick={handleAddPreset} disabled={!newPresetName.trim()}>
            Add
          </Button>
          <Button variant="outlined" onClick={() => setIsAdding(false)}>
            Cancel
          </Button>
        </Box>
      )}

      {/* Preset list */}
      {presets.length === 0 && !isAdding && (
        <Typography sx={{ textAlign: 'center', fontStyle: 'italic', color: 'text.secondary' }}>
          No presets yet. Create one to track word bonuses for common activities!
        </Typography>
      )}

      {presets.map((preset, presetIndex) => {
        const bonus = getBonus(preset);
        const selectedCount = preset.selectedWordIndices.filter(
          idx => idx < words.length && words[idx].trim() !== '',
        ).length;

        const presetReview = getReviewFor(character.reviewRequests, 'WORD_PRESET', preset.id);
        const presetId = preset.id ?? `preset-${presetIndex}`;
        const isExpanded = expandedIds.has(presetId);
        return (
          <Paper key={presetIndex} variant="outlined" sx={{ mb: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', width: '100%', gap: 1, px: 2, py: 1 }}>
              {editingIndex === presetIndex ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexGrow: 1 }}>
                  <TextField
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') handleConfirmEdit();
                      if (e.key === 'Escape') handleCancelEdit();
                    }}
                    size="small"
                    autoFocus
                    sx={{ flexGrow: 1 }}
                  />
                  <IconButton size="small" onClick={handleConfirmEdit} aria-label="Confirm rename">
                    <CheckIcon fontSize="small" />
                  </IconButton>
                  <IconButton size="small" onClick={handleCancelEdit} aria-label="Cancel rename">
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Box>
              ) : (
                <>
                  <Typography variant="h6" sx={{ flexGrow: 1 }}>
                    {preset.name}
                  </Typography>
                  <ReviewBadge review={presetReview} />
                  <Chip
                    label={`+${bonus} (${selectedCount} word${selectedCount !== 1 ? 's' : ''})`}
                    color={bonus > 0 ? 'primary' : 'default'}
                    size="small"
                    sx={{ mr: 0.5 }}
                  />
                  <Tooltip title={`Roll 1d100 + ${bonus}`}>
                    <IconButton
                      size="small"
                      onClick={() => setRollRequest({ expression: '1d100', label: preset.name, prefilledModifier: bonus })}
                      aria-label={`Roll for ${preset.name}`}
                    >
                      <CasinoIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Rename">
                    <IconButton
                      size="small"
                      onClick={() => handleStartEdit(presetIndex)}
                      aria-label="Rename preset"
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete">
                    <IconButton
                      size="small"
                      onClick={() => handleDeletePreset(presetIndex)}
                      aria-label="Delete preset"
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title={isExpanded ? 'Collapse' : 'Expand'}>
                    <IconButton
                      size="small"
                      onClick={() => toggleExpanded(presetId)}
                      aria-label={isExpanded ? `Collapse ${preset.name}` : `Expand ${preset.name}`}
                      aria-expanded={isExpanded}
                    >
                      <ExpandMoreIcon
                        fontSize="small"
                        sx={{ transition: 'transform 0.2s', transform: isExpanded ? 'rotate(180deg)' : 'none' }}
                      />
                    </IconButton>
                  </Tooltip>
                </>
              )}
            </Box>
            <Collapse in={isExpanded} unmountOnExit>
              <Box sx={{ px: 2, pb: 2 }}>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {wordEntries.map(({ word, index: wordIndex }) => (
                    <FormControlLabel
                      key={wordIndex}
                      control={
                        <Checkbox
                          checked={preset.selectedWordIndices.includes(wordIndex)}
                          onChange={() => handleToggleWord(presetIndex, wordIndex)}
                          size="small"
                        />
                      }
                      label={word}
                    />
                  ))}
                </Box>
                <Typography variant="subtitle1" sx={{ mt: 2, fontWeight: 'bold' }}>
                  Total Bonus: +{bonus}
                </Typography>
                <Box sx={{ mt: 1 }}>
                  <RequestReviewButton
                    character={character}
                    itemType="WORD_PRESET"
                    itemKey={preset.id}
                    onReviewsUpdated={reviews => setCharacter(prev => ({ ...prev, reviewRequests: reviews }))}
                  />
                </Box>
                <ReviewNoteField review={presetReview} />
              </Box>
            </Collapse>
          </Paper>
        );
      })}
      <DiceRollDialog
        open={rollRequest !== null}
        request={rollRequest}
        onResult={(result: DiceRollResult) => setRollResult(result)}
        onClose={() => setRollRequest(null)}
      />
      <DiceResultDialog
        open={rollResult !== null}
        result={rollResult}
        onClose={() => setRollResult(null)}
      />
    </Paper>
  );
};

export default WordPresets;
