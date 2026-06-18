import type { CharacterLevelEvent } from '@prisma/client';

/**
 * Whitelist of character fields that can be restored from a rollback snapshot.
 * Any other key in `beforeSnapshot` is silently ignored — the recorder layer
 * is trusted to only emit known fields, but we still gate writes at the boundary.
 */
const ROLLBACK_FIELDS = [
  'level',
  'xp',
  'growth',
  'wordsNum',
  'words',
  'favAbility',
  'interjections',
  'modifiers',
  'maxHealth',
  'currentHealth',
  'maxStamina',
  'currentStamina',
  'defense',
  'regenerationRate',
  'speed',
] as const;

export type RollbackField = (typeof ROLLBACK_FIELDS)[number];

/**
 * Build the Prisma `update.data` object for a rollback. Only fields present in
 * `beforeSnapshot` and on the whitelist are included; everything else is left
 * untouched on the character row.
 */
export function buildRollbackUpdate(beforeSnapshot: unknown): Partial<Record<RollbackField, unknown>> {
  if (!beforeSnapshot || typeof beforeSnapshot !== 'object') {
    return {};
  }
  const snapshot = beforeSnapshot as Record<string, unknown>;
  const update: Partial<Record<RollbackField, unknown>> = {};
  for (const field of ROLLBACK_FIELDS) {
    if (field in snapshot) {
      update[field] = snapshot[field];
    }
  }
  return update;
}

/**
 * Identify the events removed by rolling back to `targetEvent`. Returns them
 * most-recent-first so the caller can present them in the response.
 */
export function selectRemovedEvents(
  events: CharacterLevelEvent[],
  targetSequence: number,
): CharacterLevelEvent[] {
  return events
    .filter((e) => e.sequence >= targetSequence)
    .sort((a, b) => b.sequence - a.sequence);
}
