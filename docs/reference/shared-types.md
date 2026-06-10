---
title: Shared API types reference
summary: Every exported type from @wordsmith/shared, the package both frontend and backend depend on for wire contracts.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Shared API types reference

`@wordsmith/shared` is the only place where types crossing the network boundary are defined. Source: [`packages/shared/src/apiContracts.ts`](../../packages/shared/src/apiContracts.ts) and the barrel at [`packages/shared/src/index.ts`](../../packages/shared/src/index.ts).

Keep this file **runtime-free** (no imports of `node:*` or browser APIs) so it tree-shakes cleanly into the browser bundle.

## `AuthUser`

```ts
interface AuthUser {
  id: string;             // uuid
  email: string;          // lowercased
  displayName: string;
  emailVerified: boolean;
}
```

Returned by `GET /api/auth/me` and embedded in `SessionResponse`.

## `SessionResponse`

```ts
interface SessionResponse {
  accessToken: string;    // HS256 JWT
  user: AuthUser;
}
```

Returned by `POST /api/auth/login`, `POST /api/auth/refresh`. The access token is held in frontend memory only.

## `RegisterRequest`

```ts
interface RegisterRequest {
  email: string;
  password: string;       // backend enforces ≥10 chars
  displayName: string;
}
```

## `LoginRequest`

```ts
interface LoginRequest {
  email: string;
  password: string;
}
```

## `ApiErrorBody`

```ts
interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}
```

Universal error envelope. See [API conventions](api/index.md#error-envelope) for the list of `code` values.

## `ReviewItemType`

```ts
type ReviewItemType = 'SPECIAL_COMBAT_ABILITY' | 'WORD_PRESET' | 'LEARNED_SKILL';
```

Three character fields whose entries can require GM review.

## `ReviewStatus`

```ts
type ReviewStatus = 'PENDING' | 'APPROVED' | 'CHANGES_REQUESTED';
```

Lifecycle states for a `CharacterReviewRequest`.

## `CharacterReviewRequest`

```ts
interface CharacterReviewRequest {
  id: string;
  characterId: string;
  itemType: ReviewItemType;
  itemKey: string;            // matches the `id` on the underlying character item
  itemSnapshot: unknown;      // last submitted shape, for GM context
  status: ReviewStatus;
  playerNote: string | null;
  gmNote: string | null;
  reviewedById: string | null;
  reviewedAt: string | null;  // ISO 8601
  createdAt: string;
  updatedAt: string;
}
```

Returned in arrays by `GET /api/characters/:id` and `GET /api/gm/people/character-review/:characterId`.

## `ReviewNoteInput`

```ts
interface ReviewNoteInput {
  itemType: ReviewItemType;
  itemKey: string;
  note: string;
}
```

Sent in the optional `reviewNotes` array on `PUT /api/characters/:id` to attach a player-side note to a newly-pending review.

## See also

- [API reference](api/index.md) — endpoints that consume these types.
- [Character review workflow](../explanation/character-review-workflow.md) — how the types map to behaviour.
- [Data model](data-model.md) — the Prisma rows behind these types.
