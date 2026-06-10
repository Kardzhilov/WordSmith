---
title: API — GM people
summary: GM-owned NPC/party JSON store, party-member listings enriched with character stats, and the GM side of the character review workflow.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# API — GM people

All routes under `/api/gm/people` require `requireAuth` + `requireVerified`. Source: [packages/backend/src/routes/gm-people.ts](../../../packages/backend/src/routes/gm-people.ts).

Two surfaces in one router:

1. **GM-owned data** — a singleton-per-user JSON document for NPCs and saved-party data.
2. **Cross-user reads** — endpoints that read other users' character data via shared-party visibility (the caller and the target must share a party as creator, member, or GM observer).

## GM people document

### `GET /api/gm/people`

Returns the caller's stored `{ npcs, parties }` document, or `{ npcs: [], parties: [] }` if none.

### `PUT /api/gm/people`

Replaces the document. Body:

```json
{
  "npcs":    [ { /* opaque */ } ],
  "parties": [ { /* opaque */ } ]
}
```

**200 OK** — the persisted document.

## Party-member listings

### `GET /api/gm/people/party-members`

Returns every party visible to the caller (creator, member, or GM observer) with each member's character stats embedded plus a `pendingReviewCount` per character.

**200 OK** — array of parties with this shape per member:

```json
{
  "id": "...",
  "role": "standard",
  "character": {
    "id": "...", "name": "...", "species": "...", "level": 3,
    "currentHealth": 12, "maxHealth": 18,
    /* ... combat scalars ... */
    "sharedStats": { "stats": {...}, "shareToken": "wS_...", "lastUpdated": "..." } | null,
    "pendingReviewCount": 2
  }
}
```

### `GET /api/gm/people/character-stats/:characterId`

Read combat-relevant stats for a character that shares a party with the caller. **404 NOT_FOUND** if the visibility rule fails.

### `GET /api/gm/people/character-profile/:characterId`

Read the **fuller** character document for a party-shared character: stats + words + inventory + learned skills + special abilities + notes + modifiers.

## Character review workflow (GM side)

The player side of this workflow lives at `PUT /api/characters/:id` (see [api/characters.md](characters.md)). The GM side is here.

### `GET /api/gm/people/character-review/:characterId`

Returns every `CharacterReviewRequest` for the character, ordered by status then `updatedAt`. The handler also **lazily backfills** review rows for legacy items on the character that pre-date the review feature, so the GM can act on them immediately.

### `POST /api/gm/people/character-review/:reviewId/approve`

Marks the review `APPROVED`, clears `gmNote`, sets `reviewedById`/`reviewedAt`. Caller must share a party with the character.

### `POST /api/gm/people/character-review/:reviewId/request-changes`

```json
{ "gmNote": "Please pick a different word — that one is rank-restricted." }
```

Marks the review `CHANGES_REQUESTED`, stores `gmNote` (1–2000 chars), sets `reviewedById`/`reviewedAt`.

## Examples

```bash
TOKEN="..."

# Pull the GM dashboard view
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/gm/people/party-members

# Approve a review request
curl -X POST -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/gm/people/character-review/<reviewId>/approve

# Request changes
curl -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"gmNote":"Resubmit at a lower rank."}' \
  http://localhost:3000/api/gm/people/character-review/<reviewId>/request-changes
```

## See also

- [Character review workflow](../../explanation/character-review-workflow.md).
- [GM tools explanation](../../explanation/gm-tools.md).
- [API — Characters](characters.md) — player side.
