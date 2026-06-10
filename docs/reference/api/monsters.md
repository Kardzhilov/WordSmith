---
title: API — Monsters
summary: Per-user custom-monster CRUD plus JSON export and import.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# API — Monsters

All routes under `/api/monsters` require `requireAuth` + `requireVerified`. Source: [packages/backend/src/routes/monsters.ts](../../../packages/backend/src/routes/monsters.ts).

The static bestiary (rank-folders under [`packages/frontend/src/data/monsters/`](../../../packages/frontend/src/data/monsters/)) is **not** served by this API — it is shipped with the frontend bundle. This router is for user-authored custom monsters only.

## `GET /api/monsters/custom`

Lists the caller's custom monsters, newest-first.

**200 OK** — array of `CustomMonster`.

## `POST /api/monsters/custom`

Creates a custom monster. Body:

| Field   | Type   | Notes                                                  |
| ------- | ------ | ------------------------------------------------------ |
| `name`  | string | 1–120 chars. Unique per `(userId, name, rank)`.        |
| `rank`  | string | 1–40 chars. By convention `F`, `E`, `D`, `C`, `B`, `A`, `S`. |
| `data`  | object | Full monster JSON; same shape as static bestiary files. |

**201 Created** — the new row. **409 CONFLICT** on `(name, rank)` collision.

## `PUT /api/monsters/custom/:id`

Partial update. **200 OK** with the updated row. **404 NOT_FOUND** if id is not owned.

## `DELETE /api/monsters/custom/:id`

**204** on success. **404 NOT_FOUND** if id is not owned.

## `GET /api/monsters/custom/export`

Streams a JSON file with `Content-Disposition: attachment`. Body:

```json
{
  "version": 1,
  "exportedAt": "ISO timestamp",
  "monsters": [ { "name": "...", "rank": "E", "data": {...}, "createdAt": "...", "updatedAt": "..." } ]
}
```

## `POST /api/monsters/custom/import`

```json
{
  "version": 1,
  "monsters": [ { "name": "...", "rank": "E", "data": {...} } ]
}
```

Max 500 monsters per call. Each is inserted independently; duplicates are skipped.

**200 OK** — `{ "imported": <int>, "skipped": <int> }`.

## Example

```bash
TOKEN="..."
curl -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Goblin Chieftain","rank":"D","data":{...}}' \
  http://localhost:3000/api/monsters/custom

curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/monsters/custom/export -o bestiary.json
```

## See also

- [Monster data format reference](../monster-data-format.md).
- [How to add or update a monster](../../how-to/add-or-update-a-monster.md).
- [Bestiary generation explanation](../../explanation/bestiary-generation.md).
