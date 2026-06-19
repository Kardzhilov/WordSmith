import type { GmCharacterProfile } from '@wordsmith/shared';
import type { SharedStats } from '../../types/SharedStats';

/** Pure mapping from a GM character profile to the `SharedStats` shape the combat tracker consumes. */
export function gmProfileToSharedStats(
  profile: GmCharacterProfile,
  lastUpdated: string = new Date().toISOString(),
): SharedStats {
  const maxHealth = profile.maxHealth ?? profile.currentHealth ?? 0;
  const maxStamina = profile.maxStamina ?? profile.currentStamina ?? 0;
  return {
    version: '1.0',
    lastUpdated,
    characterId: profile.id,
    characterName: profile.name,
    species: profile.species ?? '???',
    level: profile.level ?? 0,
    xp: profile.xp ?? 0,
    stats: {
      health: { current: profile.currentHealth ?? maxHealth, max: maxHealth },
      stamina: { current: profile.currentStamina ?? maxStamina, max: maxStamina },
      defence: profile.defense ?? 0,
      regen: profile.regenerationRate ?? 0,
      speed: profile.speed ?? 0,
    },
    words: profile.words ?? [],
  };
}

export interface ResolveCharacterCombatantStatsRequest {
  characterId: string;
  /** Cached stats from the active party / people-data, when available. */
  linkedStats?: SharedStats | null;
  /** Loader for the GM character profile (e.g. `/gm/people/character-profile/:id`). */
  fetchProfile: (characterId: string) => Promise<GmCharacterProfile>;
}

/**
 * Resolves combat-usable stats for a selected character combatant. Reuses `linkedStats` when present
 * (active-party / people-data); otherwise loads the GM profile and maps it. Returns `null` if neither
 * source is available. Shared by Start Combat and the simulator so stats stay consistent.
 */
export async function resolveCharacterCombatantStats(
  { characterId, linkedStats, fetchProfile }: ResolveCharacterCombatantStatsRequest,
): Promise<SharedStats | null> {
  if (linkedStats) return linkedStats;
  try {
    const profile = await fetchProfile(characterId);
    return gmProfileToSharedStats(profile);
  } catch {
    return null;
  }
}
