---
title: API — Combat
summary: Singleton-per-user combat session persistence used by the GM Initiative Tracker.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# API — Combat

All routes under `/api/combat` require `requireAuth` + `requireVerified`. Source: [packages/backend/src/routes/combat.ts](../../../packages/backend/src/routes/combat.ts).

Each user has at most **one** active `CombatSession` row (unique on `userId`). The GM Initiative Tracker treats the backend as a simple key-value store: write the whole session on every change, read it on page load, delete it when combat ends.

## `GET /api/combat`

Returns the caller's active session, or `null` if none exists.

**200 OK** — `CombatSession | null`.

```json
{
  "id": "uuid",
  "userId": "uuid",
  "round": 3,
  "currentParticipantId": "p-7",
  "isActive": true,
  "participants": [/* opaque JSON owned by the frontend */],
  "createdAt": "...",
  "updatedAt": "..."
}
```

## `POST /api/combat`

Upserts the caller's session. Body matches `combatSchema`:

| Field                  | Type                  | Default | Notes                                       |
| ---------------------- | --------------------- | ------- | ------------------------------------------- |
| `round`                | int ≥ 1               | `1`     | Current combat round.                        |
| `currentParticipantId` | string \| null        | null    | Whose turn it is. Opaque to the backend.     |
| `isActive`             | boolean               | `true`  | Set false when ending without deleting.      |
| `participants`         | array of unknown JSON | `[]`    | Full participant list; shape owned by FE.    |

**200 OK** — the persisted session.

## `DELETE /api/combat`

Deletes the caller's session. Always **204** even when nothing existed.

## Example

```bash
TOKEN="..."
curl -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"round":1,"participants":[],"isActive":true}' \
  http://localhost:3000/api/combat
```

## See also

- [Combat system explanation](../../explanation/combat-system.md).
- [Data model](../data-model.md) — `CombatSession`.
