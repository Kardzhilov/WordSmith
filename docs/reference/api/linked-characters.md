---
title: API — Linked characters
summary: GM-side cached snapshots of other users' shared character stats.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# API — Linked characters

All routes under `/api/linked-characters` require `requireAuth` + `requireVerified`. Source: [packages/backend/src/routes/share.ts](../../../packages/backend/src/routes/share.ts) (shares a file with `/api/share`).

A `LinkedCharacter` is a per-GM, per-share-token cached snapshot of someone else's `SharedStats`. Pinning one means the GM has read access without holding the player's account.

## `GET /api/linked-characters`

Lists the caller's pinned links, most-recently-fetched first.

**200 OK** — array of `LinkedCharacter`.

## `POST /api/linked-characters`

```json
{ "shareToken": "wS_xxxxxxxxxxxx" }
```

Looks up the share, caches its stats, and creates (or refreshes) a `LinkedCharacter` row for the caller. Idempotent: re-posting the same token updates `cachedStats` and `lastFetched`.

**201 Created** — the `LinkedCharacter`. **404 NOT_FOUND** if the token is unknown.

## `POST /api/linked-characters/:id/refresh`

Re-fetches the source `SharedStats` and updates `cachedStats`. If the source has been revoked, the row is marked `status: "revoked"` and the response is **410 SHARE_REVOKED**.

**200 OK** — refreshed row.

## `DELETE /api/linked-characters/:id`

Removes the cached link. **204**. **404 NOT_FOUND** if not owned by caller.

## Example

```bash
TOKEN="..."
# Pin a share
curl -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"shareToken":"wS_AbCdEf..."}' \
  http://localhost:3000/api/linked-characters

# Force a refresh later
curl -X POST -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/linked-characters/<id>/refresh
```

## See also

- [API — Share](share.md) — the source side.
- [Sharing and linked characters](../../explanation/sharing-and-linked-characters.md).
