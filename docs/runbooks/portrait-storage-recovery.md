---
title: Recover portrait storage
summary: Restore the portraits filesystem volume, fix permissions, or rebuild portrait references.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Recover portrait storage

## When to run

- The portraits volume was lost, recreated, or restored from an old snapshot.
- `GET /api/portraits/:id` returns `404 NOT_FOUND` despite the character having `portraitFile` set.
- Disk-space recovery after a per-user quota incident.

## Prerequisites

- Shell access to the host running the backend container.
- Read of `PORTRAIT_STORAGE_DIR` (default `/app/storage/portraits` inside the container; named volume `portraits` outside).

## Steps

### 1. Verify mount and permissions

```bash
docker compose exec backend sh -c 'ls -ld "$PORTRAIT_STORAGE_DIR" && ls -l "$PORTRAIT_STORAGE_DIR" | head'
# Expect: directory exists, writable by the backend process user.
```

If the directory is missing:

```bash
docker compose exec backend mkdir -p "$PORTRAIT_STORAGE_DIR"
```

### 2. Cross-check DB references against disk

```bash
docker compose exec -T postgres psql -U wordsmith -d wordsmith -c \
  'SELECT id, "portraitFile" FROM "Character" WHERE "portraitFile" IS NOT NULL;' > /tmp/portraits.txt

docker compose exec backend sh -c 'ls "$PORTRAIT_STORAGE_DIR"' > /tmp/portraits-on-disk.txt
```

Diff the two lists. Rows in the DB whose file is missing on disk return `404` to clients.

### 3. (Optional) Drop dangling references

If a portrait file is permanently lost and you want to clear the dead reference so the UI shows the default avatar:

```bash
docker compose exec -T postgres psql -U wordsmith -d wordsmith -c \
  "UPDATE \"Character\" SET \"portraitFile\" = NULL WHERE \"portraitFile\" = '<filename>';"
```

### 4. Restart the backend (only if permissions were changed)

```bash
docker compose restart backend
```

## Verify

```bash
TOKEN="..."
curl -s -o portrait.webp -w "%{http_code}\n" \
  -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/portraits/<characterId>
# 200 — file is written; 404 — character has no portraitFile or file is missing.
```

## Quota notes

The per-user portrait quota is hard-coded at 200 MiB in [`portraits.ts`](../../packages/backend/src/routes/portraits.ts). If a user reports "storage quota exceeded" they need to delete an existing portrait via the UI (which calls `POST /api/portraits/:id` to overwrite) or by clearing `portraitFile` in the DB. There is no per-user override.

## See also

- [API — Portraits](../reference/api/portraits.md).
- [Configuration reference — Storage](../reference/configuration.md#storage).
- [How-to: work with portraits locally](../how-to/work-with-portraits-locally.md).
