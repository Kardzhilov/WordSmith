---
title: Character review workflow
summary: How player edits to reviewable character items become PENDING reviews that the GM Approves or marks Changes Requested.
mode: explanation
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Character review workflow

Three character collections are *reviewable*: `specialCombatAbilities`, `wordPresets`, and `learnedSkills`. When a player adds or edits an item in one of those arrays, the backend creates or resets a `CharacterReviewRequest` row that the GM acts on. This page describes the lifecycle so player UI, GM dashboard, and the diff function stay in agreement.

The rule data lives in [data model — `CharacterReviewRequest`](../reference/data-model.md). The wire types are in [shared types — `CharacterReviewRequest`](../reference/shared-types.md). The player-side endpoint is `PUT /api/characters/:id`; the GM-side endpoints are `/api/gm/people/character-review/*`.

## Why this exists

Two failure modes the workflow prevents:

- A player picks a powerful word the GM doesn't want in the campaign and uses it in combat before the GM notices.
- A GM only learns about a new ability when it triggers — no opportunity to suggest a rewording first.

The workflow makes the moment of acceptance explicit and auditable.

## States

```mermaid
stateDiagram-v2
  [*] --> PENDING : player adds or edits item
  PENDING --> APPROVED : GM clicks Approve
  PENDING --> CHANGES_REQUESTED : GM enters gmNote and clicks Request changes
  APPROVED --> PENDING : player edits the item
  CHANGES_REQUESTED --> PENDING : player edits the item
```

`APPROVED` and `CHANGES_REQUESTED` are terminal **for that revision**. Editing the underlying item resets the row to `PENDING` so the GM sees the new shape.

Each row is uniquely identified by `(characterId, itemType, itemKey)`. The `itemKey` is the stable `id` field the player UI puts on each entry in the three arrays — never use array index as the key.

## Save-time diff

On `POST /api/characters` and `PUT /api/characters/:id`, the route handler calls [`syncCharacterReviewRequests`](../../packages/backend/src/lib/characterReviewDiff.js) inside the same transaction. The diff compares the three reviewable arrays before-and-after:

- **New item** (`itemKey` absent in `before`) → create a `PENDING` row with `itemSnapshot` set to the new value.
- **Mutated item** (`itemKey` present in both, shape differs) → update existing row: reset to `PENDING`, refresh `itemSnapshot`, clear `gmNote`.
- **Removed item** → leave the row alone. History is preserved; the GM sees an orphaned row that they can ignore or clean up.

If the player includes a `reviewNotes: [{ itemType, itemKey, note }]` array on the same save, the matching newly-pending rows get the `note` written to `playerNote`.

```mermaid
sequenceDiagram
  actor Player
  participant SPA
  participant API
  participant DB
  Player->>SPA: Add a new word preset, save character
  SPA->>API: PUT /api/characters/<id> { ...newPreset, reviewNotes:[...]}
  API->>DB: BEGIN tx
  API->>DB: UPDATE character
  API->>DB: diff reviewable arrays
  API->>DB: INSERT CharacterReviewRequest (PENDING, snapshot, playerNote)
  API->>DB: COMMIT
  API-->>SPA: 200 Character + reviewRequests
```

## GM action

The GM dashboard pulls `GET /api/gm/people/character-review/:characterId` for each character with `pendingReviewCount > 0`. The handler **lazily backfills** review rows for any reviewable item on the character that does not yet have one (so legacy items pre-dating the feature can be approved). The list is ordered by `status` then `updatedAt` so `PENDING` rows surface first.

The two GM endpoints:

- `POST /character-review/:reviewId/approve` — sets `APPROVED`, clears `gmNote`, stamps `reviewedById`/`reviewedAt`.
- `POST /character-review/:reviewId/request-changes` — requires `{ gmNote }` (1–2000 chars), sets `CHANGES_REQUESTED`, stamps reviewer fields.

```mermaid
sequenceDiagram
  actor GM
  participant SPA
  participant API
  GM->>SPA: Open character review inbox
  SPA->>API: GET /api/gm/people/character-review/<charId>
  API-->>SPA: Reviews (PENDING first)
  GM->>SPA: Click "Request changes" with a note
  SPA->>API: POST /api/gm/people/character-review/<reviewId>/request-changes { gmNote }
  API-->>SPA: 200 Updated review (CHANGES_REQUESTED)
  Note over GM,SPA: Player sees the note on next character open
```

## Permissions

The GM endpoints require that the caller shares a party with the target character (creator, member, or GM observer). A user is not allowed to see another user's reviews unless they are in the same party. The player endpoint trivially requires ownership.

## Edge cases

- **Renaming an item without changing `id`.** The diff treats this as a mutation → resets to `PENDING`. Correct: the GM should re-approve.
- **Deleting and re-adding the same `id`.** Two writes: the delete leaves the row untouched (terminal state preserved), the re-add updates the row to `PENDING`. Correct.
- **Player edits and submits without picking a new state for an approved item.** No diff → no change. The row stays `APPROVED`. Correct: changing only the `playerNote` does not invalidate a previously-approved entry.
- **Race: GM approves while player is saving.** Optimistic-concurrency at the character level (`updatedAt`) usually rejects the player's stale save with `409 CONFLICT`. The GM's approval lands on the freshly-resubmitted version after the player reloads.

## See also

- [Data model — `CharacterReviewRequest`](../reference/data-model.md).
- [Shared types](../reference/shared-types.md).
- [API — Characters](../reference/api/characters.md) — player side.
- [API — GM people](../reference/api/gm-people.md) — GM side.
- [ADR 0013](../adr/0013-character-review-request-workflow.md).
