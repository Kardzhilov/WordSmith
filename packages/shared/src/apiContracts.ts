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

export const CHARACTER_SPECIES = [
  'Human',
  'Arcan',
  'Beastkin',
  'Changeling',
  'Dwarf',
  'Elf',
  'Moleman',
] as const;

export type CharacterSpeciesName = typeof CHARACTER_SPECIES[number];

/** Reserved id for the team that is hostile to every other team. */
export const ENEMIES_TEAM_ID = 'enemies';
/** Default id for the primary player/allies team in a new encounter. */
export const DEFAULT_PLAYER_TEAM_ID = 'players';

export interface EncounterTeam {
  id: string;
  label: string;
  isHostileToAll?: boolean;
}

/** Canonical two-team default (players + reserved enemies) used by the builder, the legacy read adapter, and the simulator. */
export function defaultEncounterTeams(): EncounterTeam[] {
  return [
    { id: DEFAULT_PLAYER_TEAM_ID, label: 'Players' },
    { id: ENEMIES_TEAM_ID, label: 'Enemies', isHostileToAll: true },
  ];
}

export interface StaticMonsterEncounterTemplate {
  kind: 'staticMonster';
  rank: string;
  name: string;
  quantity: number;
  sourceFile?: string;
  /** Team id. Optional in the type; required at the /api/gm/encounters write boundary. */
  team?: string;
}

export interface CustomMonsterEncounterTemplate {
  kind: 'customMonster';
  customMonsterId: string;
  rank: string;
  name: string;
  quantity: number;
  snapshot?: unknown;
  /** Team id. Optional in the type; required at the /api/gm/encounters write boundary. */
  team?: string;
}

export interface PartyCharacterEncounterTemplate {
  kind: 'partyCharacter';
  characterId: string;
  nameSnapshot: string;
  /** Owning party of this character. Optional in the type; required at the /api/gm/encounters write boundary. */
  partyId?: string;
  /** Team id. Optional in the type; required at the /api/gm/encounters write boundary. */
  team?: string;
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

/**
 * GM-owned encounter — the API representation of a `SavedEncounter` row generalized to
 * multiple parties and N teams. `partyId` is nullable (an encounter may reference no party).
 */
export interface GmEncounterSummary {
  id: string;
  gmUserId: string;
  partyId: string | null;
  name: string;
  description: string | null;
  teams: EncounterTeam[];
  difficultySnapshot: EncounterDifficultySnapshot | null;
  createdAt: string;
  updatedAt: string;
}

export interface GmEncounter extends GmEncounterSummary {
  participantTemplates: EncounterParticipantTemplate[];
}

export interface CreateGmEncounterRequest {
  name: string;
  description?: string | null;
  teams: EncounterTeam[];
  participantTemplates: EncounterParticipantTemplate[];
  difficultySnapshot?: EncounterDifficultySnapshot | null;
}

export type UpdateGmEncounterRequest = Partial<CreateGmEncounterRequest>;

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
