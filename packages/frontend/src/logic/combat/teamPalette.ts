import { DEFAULT_PLAYER_TEAM_ID, ENEMIES_TEAM_ID, defaultEncounterTeams } from '@wordsmith/shared';

/**
 * Colour-blind-safe team palette (Okabe–Ito derived) keyed by team id. Canonical teams get fixed,
 * high-contrast hues; custom team ids hash deterministically into the remaining palette so the same
 * id always maps to the same colour (architecture C3 — frontend-derived team colours, no DB column).
 */
const CANONICAL_COLORS: Record<string, string> = {
  [DEFAULT_PLAYER_TEAM_ID]: '#0072b2', // blue
  [ENEMIES_TEAM_ID]: '#d55e00', // vermillion
};

const CUSTOM_COLORS = [
  '#009e73', // bluish green
  '#cc79a7', // reddish purple
  '#e69f00', // orange
  '#56b4e9', // sky blue
  '#f0e442', // yellow
  '#000000', // black
];

function hashTeamId(teamId: string): number {
  let hash = 0;
  for (let i = 0; i < teamId.length; i += 1) {
    hash = (hash * 31 + teamId.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/** Returns a stable hex colour for a team id. */
export function teamColor(teamId: string): string {
  const canonical = CANONICAL_COLORS[teamId];
  if (canonical) return canonical;
  return CUSTOM_COLORS[hashTeamId(teamId) % CUSTOM_COLORS.length];
}

/** Resolves a display label: explicit override → canonical default → the id itself. */
export function resolveTeamLabel(teamId: string, teamLabel?: string): string {
  if (teamLabel && teamLabel.trim().length > 0) return teamLabel;
  const canonical = defaultEncounterTeams().find((team) => team.id === teamId);
  return canonical?.label ?? teamId;
}
