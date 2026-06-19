/**
 * API contract types shared between the backend and frontend.
 * Grow this file as new endpoints land. Keep it free of runtime imports
 * so it remains tree-shakeable in browser bundles.
 */

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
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

export interface StaticMonsterEncounterTemplate {
  kind: 'staticMonster';
  rank: string;
  name: string;
  quantity: number;
  sourceFile?: string;
}

export interface CustomMonsterEncounterTemplate {
  kind: 'customMonster';
  customMonsterId: string;
  rank: string;
  name: string;
  quantity: number;
  snapshot?: unknown;
}

export interface PartyCharacterEncounterTemplate {
  kind: 'partyCharacter';
  characterId: string;
  nameSnapshot: string;
}

export type EncounterParticipantTemplate =
  | StaticMonsterEncounterTemplate
  | CustomMonsterEncounterTemplate
  | PartyCharacterEncounterTemplate;

export interface EncounterDifficultySnapshot {
  version: number;
  label: string;
  totalThreat: number;
  partySize: number;
  averagePartyLevel?: number;
  calculatedAt?: string;
  capabilityGaps?: unknown[];
}

export interface SavedEncounterSummary {
  id: string;
  gmUserId: string;
  partyId: string;
  name: string;
  description: string | null;
  difficultySnapshot: EncounterDifficultySnapshot | null;
  createdAt: string;
  updatedAt: string;
}

export interface SavedEncounter extends SavedEncounterSummary {
  participantTemplates: EncounterParticipantTemplate[];
}

export interface CreateSavedEncounterRequest {
  name: string;
  description?: string | null;
  participantTemplates: EncounterParticipantTemplate[];
  difficultySnapshot?: EncounterDifficultySnapshot | null;
}

export type UpdateSavedEncounterRequest = Partial<CreateSavedEncounterRequest>;

export interface GmCharacterProfile {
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
  favAbility?: boolean;
  credits?: number;
  channelingStone?: string | null;
  learnedSkills?: unknown;
  inventory?: unknown;
  specialCombatAbilities?: unknown;
  notes?: unknown;
  wordPresets?: unknown;
  modifiers?: unknown;
}

export type GetGmCharacterProfileResponse = GmCharacterProfile;

export interface EncounterSimulationCapabilityGap {
  code: 'missingFullCharacterProfile' | 'missingLinkedStatsFallback';
  severity: 'warning' | 'error';
  participantId: string;
  participantName: string;
  message: string;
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

/** Kinds of mutation recorded on a character's level-up history timeline. */
export type LevelEventKind = 'XP_LEVEL_UP' | 'GROWTH_SPEND' | 'WORD_SLOT_CHANGE';

/** One immutable entry in a character's level-up history. */
export interface LevelEvent {
  id: string;
  characterId: string;
  /** Monotonically increasing per-character ordering, assigned server-side. */
  sequence: number;
  kind: LevelEventKind;
  /** Short human-readable label rendered in the timeline. */
  summary: string;
  /** Kind-specific forward-facing payload (e.g. `{ fromLevel, toLevel, xpConsumed }`). */
  payload: unknown;
  createdAt: string;
}

/** Request body for `POST /api/characters/:id/level-events`. */
export interface CreateLevelEventRequest {
  kind: LevelEventKind;
  summary: string;
  payload: unknown;
  /**
   * Prior values of the character fields this event mutates. Authoritative
   * source for rollback — restoring this object undoes the event.
   */
  beforeSnapshot: Record<string, unknown>;
  /** Optimistic-concurrency token: character's `updatedAt` at the time of mutation. */
  characterUpdatedAt: string;
}

/** Response body for `POST /api/characters/:id/level-events/:eventId/rollback`. */
export interface RollbackResponse {
  /** Full character after rollback (mirrors `GET /characters/:id`). */
  character: unknown;
  /** Events removed by the rollback (most recent first). */
  removedEvents: LevelEvent[];
}
