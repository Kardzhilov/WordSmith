import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Collapse,
  Typography,
} from '@mui/material';
import type { Character, WordPreset } from '../../types/Character';
import type { CharacterReviewRequest } from '@wordsmith/shared';
import type { SpecialCombatAbility } from '../../types/SpecialCombatAbility';
import { apiRequest } from '../../services/apiClient';
import logger from '../../utils/logger';
import {
  getOutstandingReviewCount,
  getChangesRequestedCount,
} from '../../logic/reviews';

interface ReviewBannerProps {
  character: Character;
  setCharacter: React.Dispatch<React.SetStateAction<Character>>;
}

interface LearnedSkillLike { id?: string; name?: string }

/**
 * Player-facing banner that summarizes pending GM reviews and changes
 * requested. Shows item names and any GM note so the player can act without
 * opening every accordion. Re-fetches reviewRequests on mount and on window
 * focus so feedback shows up without requiring a full re-login.
 */
const ReviewBanner: React.FC<ReviewBannerProps> = ({ character, setCharacter }) => {
  const [open, setOpen] = useState(false);
  const charId = character.id;

  // Keep a ref to setCharacter so the refresh callback's identity is stable
  // across parent re-renders (the context's setter is not memoized).
  const setCharacterRef = useRef(setCharacter);
  useEffect(() => { setCharacterRef.current = setCharacter; }, [setCharacter]);

  const refresh = useCallback(async () => {
    if (!charId) return;
    try {
      const fresh = await apiRequest<Character>(`/characters/${charId}`);
      if (!fresh?.reviewRequests) return;
      const incoming = fresh.reviewRequests;
      setCharacterRef.current(prev => {
        // Skip the update if nothing meaningful changed — otherwise we'd
        // produce a new character ref every refresh and re-trigger this effect.
        const current = prev.reviewRequests ?? [];
        if (current.length === incoming.length) {
          const same = incoming.every((r, i) => {
            const c = current[i];
            return c
              && c.id === r.id
              && c.status === r.status
              && c.gmNote === r.gmNote
              && c.playerNote === r.playerNote
              && c.updatedAt === r.updatedAt;
          });
          if (same) return prev;
        }
        return { ...prev, reviewRequests: incoming };
      });
    } catch (err) {
      logger.debug('ReviewBanner refresh failed:', err);
    }
  }, [charId]);

  useEffect(() => {
    void refresh();
    const onFocus = () => { void refresh(); };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refresh]);

  const reviews = character.reviewRequests;
  const outstanding = getOutstandingReviewCount(reviews);
  if (outstanding === 0) return null;
  const changes = getChangesRequestedCount(reviews);
  const pending = outstanding - changes;

  const abilityNameById = new Map<string, string>(
    (character.specialCombatAbilities ?? []).map((a: SpecialCombatAbility) => [a.id ?? '', a.name ?? 'Ability']),
  );
  const presetNameById = new Map<string, string>(
    (character.wordPresets ?? []).map((p: WordPreset) => [p.id ?? '', p.name ?? 'Preset']),
  );
  const skillNameById = new Map<string, string>(
    ((character.learnedSkills ?? []) as LearnedSkillLike[]).map(s => [s.id ?? '', s.name ?? 'Skill']),
  );

  const locationFor = (r: CharacterReviewRequest): { tab: string; type: string; name: string } => {
    if (r.itemType === 'SPECIAL_COMBAT_ABILITY') {
      return { tab: 'Combat', type: 'Combat Ability', name: abilityNameById.get(r.itemKey) ?? r.itemKey };
    }
    if (r.itemType === 'WORD_PRESET') {
      return { tab: 'Skills', type: 'Word Preset', name: presetNameById.get(r.itemKey) ?? r.itemKey };
    }
    return { tab: 'Skills', type: 'Learned Skill', name: skillNameById.get(r.itemKey) ?? r.itemKey };
  };

  const visible = (reviews ?? []).filter(r => r.status !== 'APPROVED');

  return (
    <Alert
      severity={changes > 0 ? 'warning' : 'info'}
      sx={{ mb: 2 }}
      data-testid="review-banner"
      action={
        <Button color="inherit" size="small" onClick={() => setOpen(o => !o)}>
          {open ? 'Hide' : 'Show'} details
        </Button>
      }
    >
      <AlertTitle>
        {pending > 0 && <span>{pending} item{pending !== 1 ? 's' : ''} pending GM review.</span>}
        {pending > 0 && changes > 0 && ' '}
        {changes > 0 && <span>{changes} item{changes !== 1 ? 's' : ''} need changes from you.</span>}
      </AlertTitle>
      <Collapse in={open}>
        <Box sx={{ mt: 1 }}>
          {visible.map(r => {
            const loc = locationFor(r);
            const statusLabel = r.status === 'PENDING' ? 'pending GM review' : 'changes requested';
            return (
              <Typography key={r.id} variant="body2" sx={{ mb: 0.5 }}>
                <strong>{loc.type} — {loc.name}</strong>
                {' '}<Typography component="span" variant="caption" color="text.secondary">({statusLabel})</Typography>
                {' · '}<em>Open the {loc.tab} tab to view details</em>
              </Typography>
            );
          })}
        </Box>
      </Collapse>
    </Alert>
  );
};

export default ReviewBanner;
