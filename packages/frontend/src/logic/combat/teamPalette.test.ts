import { describe, it, expect } from 'vitest';
import { DEFAULT_PLAYER_TEAM_ID, ENEMIES_TEAM_ID } from '@wordsmith/shared';
import { teamColor, resolveTeamLabel } from './teamPalette';

describe('teamPalette', () => {
  it('assigns distinct, stable hex colours to the canonical teams', () => {
    expect(teamColor(DEFAULT_PLAYER_TEAM_ID)).toMatch(/^#[0-9a-fA-F]{6}$/);
    expect(teamColor(ENEMIES_TEAM_ID)).toMatch(/^#[0-9a-fA-F]{6}$/);
    expect(teamColor(DEFAULT_PLAYER_TEAM_ID)).not.toBe(teamColor(ENEMIES_TEAM_ID));
  });

  it('returns a stable colour for the same custom team id', () => {
    expect(teamColor('team-a')).toBe(teamColor('team-a'));
    expect(teamColor('team-a')).toMatch(/^#[0-9a-fA-F]{6}$/);
  });

  it('resolves labels from explicit override, canonical default, then id fallback', () => {
    expect(resolveTeamLabel(DEFAULT_PLAYER_TEAM_ID)).toBe('Players');
    expect(resolveTeamLabel(ENEMIES_TEAM_ID)).toBe('Enemies');
    expect(resolveTeamLabel('team-a', 'Raiders')).toBe('Raiders');
    expect(resolveTeamLabel('team-a')).toBe('team-a');
  });

  it('prefers an explicit label even for canonical ids', () => {
    expect(resolveTeamLabel(DEFAULT_PLAYER_TEAM_ID, 'Heroes')).toBe('Heroes');
  });
});
