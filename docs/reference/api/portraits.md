---
title: API — Portraits
summary: Multipart upload and authenticated serve for character portrait images.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# API — Portraits

All routes under `/api/portraits` require `requireAuth` + `requireVerified`. Source: [packages/backend/src/routes/portraits.ts](../../../packages/backend/src/routes/portraits.ts).

Uploads are processed with [sharp](https://github.com/lovell/sharp): resized to max 1024 px wide, re-encoded as WebP at quality 85, and written to disk under `PORTRAIT_STORAGE_DIR` as `<characterId>.webp`.

## Limits

| Limit                   | Value                                  |
| ----------------------- | -------------------------------------- |
| Per-upload max size     | 10 MiB                                 |
| Max source image side   | 4096 px                                |
| Accepted source MIME    | `image/png`, `image/jpeg`, `image/webp` |
| Per-user storage quota  | 200 MiB across all portraits           |
| Output format           | WebP (`image/webp`)                    |

Sharp re-inspects the bytes — a file with a fake MIME header is rejected.

## `GET /api/portraits/:id`

Streams the portrait for the given character. Owner-only.

**200 OK** — `Content-Type: image/webp`, raw image body.
**404 NOT_FOUND** — character does not belong to the caller, or no portrait set.

## `POST /api/portraits/:id`

`multipart/form-data` with a single field `file`. Owner-only.

```bash
TOKEN="..."
curl -X POST -H "Authorization: Bearer $TOKEN" \
  -F "file=@portrait.png" \
  http://localhost:3000/api/portraits/<characterId>
# 201 {"portraitFile":"<characterId>.webp"}
```

**201 Created** — `{ "portraitFile": "<characterId>.webp" }`. **400 BAD_REQUEST** for unsupported MIME, oversize dimensions, or quota exceeded.

## See also

- [Configuration reference](../configuration.md#storage) — `PORTRAIT_STORAGE_DIR`.
- [How-to: work with portraits locally](../../how-to/work-with-portraits-locally.md).
- [Runbook: portrait storage recovery](../../runbooks/portrait-storage-recovery.md).
