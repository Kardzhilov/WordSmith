---
title: Characters API
summary: CRUD endpoints for player characters, including optimistic-concurrency rules and the review-note side channel.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Characters API

Defined in [packages/backend/src/routes/characters.ts](../../../packages/backend/src/routes/characters.ts). Mounted at `/api/characters`. Every endpoint requires `Authorization: Bearer <token>` and a verified email. All reads and writes are scoped to `req.user.sub`.

## `GET /api/characters`

List the authenticated user's characters, newest-updated first. Includes `reviewRequests` for each character.

**Response**: `200 OK` — `Character[]` (Prisma shape, with `reviewRequests: CharacterReviewRequest[]`).

## `POST /api/characters`

Create a character.

**Body**: a partial `Character` shape (validated by Zod). Identity-bearing scalars (`name`, `species`, `level`, …) are validated; opaque JSON fields (`modifiers`, `inventory`, `specialCombatAbilities`, etc.) pass through. `species` must be one of the supported character species in `CHARACTER_SPECIES`; unknown or retired species are rejected.

```json
{
  "name": "Aria",
  "species": "Human",
  "level": 1,
  "xp": 0,
  "currentHealth": 13,
  "maxHealth": 13,
  "defense": 40,
  "currentStamina": 5,
  "maxStamina": 5,
  "speed": 10,
  "schemaVersion": 1
}
```

**Responses**

- `201 Created` — the created `Character` with any auto-generated `reviewRequests`.
- `400 VALIDATION_ERROR` — bad scalar types, missing required fields, or unsupported `species`.

Side effect: any items in `specialCombatAbilities`, `wordPresets`, or `learnedSkills` that carry a stable `id` produce a `PENDING` `CharacterReviewRequest` row.

## `GET /api/characters/:id`

Fetch one character by id.

**Responses**

- `200 OK` — the `Character` plus `reviewRequests`.
- `400 BAD_REQUEST` — `:id` is not a UUID.
- `404 NOT_FOUND` — character missing or not owned by this user.

## `PUT /api/characters/:id`

Update a character. Optimistic-concurrency-protected.

**Body**: a partial `Character`, plus optional fields:

- `updatedAt`: the `updatedAt` value the client last saw. If the server's `updatedAt` is newer than this by more than 1 second, the request is rejected with `409 CONFLICT`.
- `reviewNotes`: array of `{ itemType, itemKey, note }` to attach to specific review rows for items being added or modified. See [shared types](../shared-types.md).

**Responses**

- `200 OK` — the updated `Character` with refreshed `reviewRequests`.
- `400 VALIDATION_ERROR` — bad scalar types or unsupported `species`.
- `404 NOT_FOUND` — id not found or not owned.
- `409 CONFLICT` — stale write. Body includes `details.serverUpdatedAt`.

Side effect: review-request rows are added, updated, or marked stale based on the diff against the previous values of the three reviewable JSON fields. See [character review workflow](../../explanation/character-review-workflow.md).

## `DELETE /api/characters/:id`

**Responses**

- `204 No Content` — character deleted (cascades to `PartyMember`, `SharedStats`, `CharacterReviewRequest`, `CharacterLevelEvent`).
- `404 NOT_FOUND` — id not found or not owned.

## Level-up history

Each character has an immutable, append-only audit log of XP-driven level-ups and growth-point spends. The player can roll back to any prior entry, which atomically restores the captured snapshot and deletes every later event in the same transaction. See [character system explanation](../../explanation/character-system.md#level-up-history-and-rollback) and [ADR 0014](../../adr/0014-character-level-event-history.md).

### `GET /api/characters/:id/level-events`

List events for a character, newest first (`sequence DESC`).

**Responses**

- `200 OK` — `LevelEvent[]` (shape from [`@wordsmith/shared`](../shared-types.md)).
- `400 BAD_REQUEST` — `:id` is not a UUID.
- `404 NOT_FOUND` — character missing or not owned by this user.

### `POST /api/characters/:id/level-events`

Append a new event. The server assigns `sequence = max(existing) + 1` inside a transaction.

**Body**: `CreateLevelEventRequest`.

| Field | Type | Notes |
| --- | --- | --- |
| `kind` | `'XP_LEVEL_UP' \| 'GROWTH_SPEND' \| 'WORD_SLOT_CHANGE'` | Validated. Unknown values reject with `400`. |
| `summary` | `string` (1–200) | Human-readable label rendered in the timeline. |
| `payload` | `unknown` | Kind-specific forward data (e.g. `{ fromLevel, toLevel, xpConsumed }`). |
| `beforeSnapshot` | `Record<string, unknown>` | Prior values of the character fields this event mutated. Authoritative source for rollback. |
| `characterUpdatedAt` | `string` (ISO datetime, optional) | Optimistic-concurrency token. If newer than the server's `updatedAt` by more than 1 second, rejects with `409`. |

Only whitelisted snapshot fields apply during rollback: `level`, `xp`, `growth`, `wordsNum`, `words`, `favAbility`, `interjections`, `modifiers`, `maxHealth`, `currentHealth`, `maxStamina`, `currentStamina`, `defense`, `regenerationRate`, `speed`. Any other key in `beforeSnapshot` is ignored on rollback.

**Responses**

- `201 Created` — the persisted `LevelEvent`.
- `400 BAD_REQUEST` — bad `kind`, missing fields, or malformed UUID param.
- `404 NOT_FOUND` — character missing or not owned.
- `409 CONFLICT` — `characterUpdatedAt` is stale.

### `POST /api/characters/:id/level-events/:eventId/rollback`

Roll the character back to the state captured by the event's `beforeSnapshot`. The event itself and every event with `sequence >= target.sequence` are deleted in the same transaction. The character row is updated atomically.

**Body**: ignored.

**Responses**

- `200 OK` — `RollbackResponse` = `{ character, removedEvents }` where `removedEvents` lists the deleted events most-recent first.
- `400 BAD_REQUEST` — `:id` or `:eventId` is not a UUID.
- `404 NOT_FOUND` — character not owned, or `eventId` does not belong to this character.

## See also

- [Character schema](../character-schema.md) — full JSON shape, including the three reviewable fields.
- [Character review workflow](../../explanation/character-review-workflow.md).
- [Portraits API](portraits.md) — separate endpoint for character images.
