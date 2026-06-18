/**
 * Slice 0 stub of the contract-conformance test. Slice 5 finalizes this with
 * fixtures pulled from real backend route handlers and frontend services.
 *
 * Shape: any compile-time mismatch between a hand-rolled fixture and the
 * shared contract type fails the test file load. Vitest then runs the
 * runtime assertions below as a sanity check.
 */
import { describe, it, expect } from 'vitest';
import type {
  AuthUser,
  SessionResponse,
  RegisterRequest,
  LoginRequest,
  ApiErrorBody,
  CharacterReviewRequest,
  ReviewStatus,
  ReviewItemType,
  ReviewNoteInput,
  LevelEvent,
  LevelEventKind,
  CreateLevelEventRequest,
  RollbackResponse,
} from '../src/index.js';

const backendSessionResponse: SessionResponse = {
  accessToken: 'abc.def.ghi',
  user: {
    id: 'u1',
    email: 'alice@example.com',
    displayName: 'Alice',
    emailVerified: true,
  } satisfies AuthUser,
};

const frontendRegisterBody: RegisterRequest = {
  email: 'alice@example.com',
  password: 'correct-horse-battery',
  displayName: 'Alice',
};

const frontendLoginBody: LoginRequest = {
  email: 'alice@example.com',
  password: 'correct-horse-battery',
};

const backendErrorBody: ApiErrorBody = {
  error: { code: 'INVALID_CREDENTIALS', message: 'Bad email or password' },
};

const status: ReviewStatus = 'PENDING';
const itemType: ReviewItemType = 'SPECIAL_COMBAT_ABILITY';

const reviewRecord: CharacterReviewRequest = {
  id: 'r1',
  characterId: 'c1',
  itemType,
  itemKey: 'k1',
  itemSnapshot: { foo: 'bar' },
  status,
  playerNote: null,
  gmNote: null,
  reviewedById: null,
  reviewedAt: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const noteInput: ReviewNoteInput = {
  itemType: 'WORD_PRESET',
  itemKey: 'k2',
  note: 'Please review',
};

const xpKind: LevelEventKind = 'XP_LEVEL_UP';

const xpEvent: LevelEvent = {
  id: 'evt-1',
  characterId: 'c1',
  sequence: 1,
  kind: xpKind,
  summary: 'Leveled 1 → 2',
  payload: { fromLevel: 1, toLevel: 2, xpConsumed: 3 },
  createdAt: new Date().toISOString(),
};

const createXpEvent: CreateLevelEventRequest = {
  kind: 'XP_LEVEL_UP',
  summary: 'Leveled 1 → 2',
  payload: { fromLevel: 1, toLevel: 2, xpConsumed: 3 },
  beforeSnapshot: { level: 1, xp: 3, growth: 0, wordsNum: 3 },
  characterUpdatedAt: new Date().toISOString(),
};

const rollback: RollbackResponse = {
  character: { id: 'c1', level: 1, xp: 0 },
  removedEvents: [xpEvent],
};

describe('@wordsmith/shared contract conformance (stub)', () => {
  it('backend session response shape assigns to SessionResponse', () => {
    expect(backendSessionResponse.accessToken).toBeTypeOf('string');
    expect(backendSessionResponse.user.emailVerified).toBe(true);
  });

  it('frontend auth request shapes assign to RegisterRequest / LoginRequest', () => {
    expect(frontendRegisterBody.email).toBe(frontendLoginBody.email);
  });

  it('error body shape assigns to ApiErrorBody', () => {
    expect(backendErrorBody.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('review record shape assigns to CharacterReviewRequest', () => {
    expect(reviewRecord.status).toBe('PENDING');
    expect(noteInput.itemType).toBe('WORD_PRESET');
  });

  it('level event shapes assign to LevelEvent / CreateLevelEventRequest / RollbackResponse', () => {
    expect(xpEvent.kind).toBe('XP_LEVEL_UP');
    expect(createXpEvent.beforeSnapshot).toBeDefined();
    expect(rollback.removedEvents).toHaveLength(1);
  });
});
