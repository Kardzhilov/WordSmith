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

**Body**: a partial `Character` shape (validated by Zod). Identity-bearing scalars (`name`, `species`, `level`, …) are validated; opaque JSON fields (`modifiers`, `inventory`, `specialCombatAbilities`, etc.) pass through.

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
- `400 VALIDATION_ERROR` — bad scalar types or missing required fields.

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
- `404 NOT_FOUND` — id not found or not owned.
- `409 CONFLICT` — stale write. Body includes `details.serverUpdatedAt`.

Side effect: review-request rows are added, updated, or marked stale based on the diff against the previous values of the three reviewable JSON fields. See [character review workflow](../../explanation/character-review-workflow.md).

## `DELETE /api/characters/:id`

**Responses**

- `204 No Content` — character deleted (cascades to `PartyMember`, `SharedStats`, `CharacterReviewRequest`).
- `404 NOT_FOUND` — id not found or not owned.

## See also

- [Character schema](../character-schema.md) — full JSON shape, including the three reviewable fields.
- [Character review workflow](../../explanation/character-review-workflow.md).
- [Portraits API](portraits.md) — separate endpoint for character images.
