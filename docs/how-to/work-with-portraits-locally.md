---
title: Work with portraits locally
summary: Configure local portrait storage, upload a portrait, find the files on disk, and reset state.
mode: how-to
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Work with portraits locally

## Before you start

- The dev environment is running.
- You're signed in as a verified user with at least one character.

## 1. Set the storage directory

For local dev, point `PORTRAIT_STORAGE_DIR` at a folder you can browse. Edit `packages/backend/.env`:

```bash
PORTRAIT_STORAGE_DIR=./storage/portraits
```

Create the folder and restart the backend:

```bash
mkdir -p packages/backend/storage/portraits
npm -w @wordsmith/backend run dev
```

In docker compose deployments, the path is `/app/storage/portraits` inside the container, mounted from the `portraits` named volume.

## 2. Upload a portrait via the UI

In the SPA, open a character sheet. Click the avatar. Pick a PNG, JPEG, or WebP up to 10 MiB. The upload calls `POST /api/portraits/:characterId`.

The backend pipes the bytes through `sharp`:

1. Verifies actual format from the file's magic bytes (a fake MIME header is rejected).
2. Rejects images wider or taller than 4096 px.
3. Resizes to ≤ 1024 px wide, re-encodes as WebP quality 85.
4. Writes `<characterId>.webp` to `PORTRAIT_STORAGE_DIR`.

## 3. Inspect the files on disk

```bash
ls -lh packages/backend/storage/portraits
# <character-uuid>.webp   42K
```

The filename is **always** `<characterId>.webp` regardless of the source format. There's no path-traversal surface — the filename is derived server-side.

## 4. Hit the serve endpoint directly

```bash
TOKEN="..."   # bearer token from /auth/login
curl -s -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/portraits/<characterId> \
  -o /tmp/portrait.webp

file /tmp/portrait.webp
# /tmp/portrait.webp: RIFF (little-endian) data, Web/P image
```

## 5. Quotas and limits

| Limit                  | Value         |
| ---------------------- | ------------- |
| Per-upload max size    | 10 MiB        |
| Max source dimension   | 4096 px       |
| Output format          | `image/webp`  |
| Per-user storage quota | 200 MiB total |

Hitting the per-user quota returns `400 BAD_REQUEST` with `error.message` *"Storage quota exceeded — delete an existing portrait to free space"*. The fix is to overwrite an existing portrait (which replaces, not adds) or delete one.

## 6. Reset local portrait state

To wipe every portrait in dev:

```bash
rm -rf packages/backend/storage/portraits/*
docker compose exec -T postgres psql -U wordsmith -d wordsmith -c \
  'UPDATE "Character" SET "portraitFile" = NULL;'
```

The UI will fall back to default avatars.

## See also

- [API — Portraits](../reference/api/portraits.md).
- [Configuration reference — Storage](../reference/configuration.md#storage).
- [Runbook: portrait storage recovery](../runbooks/portrait-storage-recovery.md).
