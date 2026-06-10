---
title: API — Share
summary: Public token-gated read of a character's shared stats, plus owner-side enable and disable.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# API — Share

Routes under `/api/share`. Source: [packages/backend/src/routes/share.ts](../../../packages/backend/src/routes/share.ts).

`GET /:token` is public. All other routes require `requireAuth` + `requireVerified` and operate only on characters the caller owns.

## `GET /api/share/:token`

Public read of a `SharedStats` row by its share token. No authentication.

**200 OK**

```json
{
  "shareToken": "wS_xxxxxxxxxxxx",
  "characterName": "Ada",
  "stats": { /* opaque JSON snapshot */ },
  "lastUpdated": "2026-06-10T12:00:00.000Z"
}
```

**404 NOT_FOUND** if the token is unknown or has been revoked.

## `POST /api/share/:charId`

Owner-only. Enables sharing for one of the caller's characters, or updates the stored stats snapshot. The share token is generated on first call and **stable across updates** so existing links keep working.

```http
POST /api/share/<characterId>
Authorization: Bearer ...
Content-Type: application/json

{ "stats": { /* whatever the frontend wants to share */ } }
```

**200 OK** — the `SharedStats` row, including `shareToken`.

## `DELETE /api/share/:charId`

Owner-only. Revokes sharing by deleting the `SharedStats` row. `LinkedCharacter` rows pointing at the token will return `410 SHARE_REVOKED` on their next refresh.

**204 No Content**.

## Example

```bash
# Owner enables sharing
curl -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"stats":{"hp":17,"defense":50}}' \
  http://localhost:3000/api/share/<characterId>
# {"shareToken":"wS_AbCdEf...","stats":{...},...}

# Anyone reads
curl http://localhost:3000/api/share/wS_AbCdEf...
```

## See also

- [API — Linked characters](linked-characters.md) — the GM-side consumer of share tokens.
- [Sharing and linked characters](../../explanation/sharing-and-linked-characters.md).
- [Data model](../data-model.md) — `SharedStats`, `LinkedCharacter`.
