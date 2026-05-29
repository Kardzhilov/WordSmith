/**
 * API contract types shared between the backend and frontend.
 * Grow this file as new endpoints land. Keep it free of runtime imports
 * so it remains tree-shakeable in browser bundles.
 */

export type StorageBackend = 'API';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  storageBackend: StorageBackend;
}

export interface SessionResponse {
  accessToken: string;
  user: AuthUser;
}

export interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}

/** Item categories on a character that require GM review when added or edited. */
export type ReviewItemType = 'SPECIAL_COMBAT_ABILITY' | 'WORD_PRESET' | 'LEARNED_SKILL';

export type ReviewStatus = 'PENDING' | 'APPROVED' | 'CHANGES_REQUESTED';

/** GM review request record for a single character item. */
export interface CharacterReviewRequest {
  id: string;
  characterId: string;
  itemType: ReviewItemType;
  /** Stable per-item id (matches the `id` on the SpecialCombatAbility / WordPreset / learnedSkill). */
  itemKey: string;
  /** Snapshot of the item as last submitted by the player. */
  itemSnapshot: unknown;
  status: ReviewStatus;
  playerNote: string | null;
  gmNote: string | null;
  reviewedById: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Optional body field on PUT /characters/:id allowing the player to attach a note to a review. */
export interface ReviewNoteInput {
  itemType: ReviewItemType;
  itemKey: string;
  note: string;
}
