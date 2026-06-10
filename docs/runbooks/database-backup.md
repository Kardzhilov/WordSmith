---
title: Back up the database
summary: Take a logical dump of the WordSmith Postgres database for offline storage.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Back up the database

## When to run

- On any schedule the deployment requires (daily is a sensible default).
- Before any [database migrate](database-migrate.md), [JWT secret rotation](jwt-secret-rotation.md), or destructive operation.
- Before applying a manual fix in `psql`.

## Prerequisites

- Docker access on the host running the `postgres` container.
- Write access to the backup destination (local disk, S3 bucket, etc.).
- `pg_dump` available inside the container image (the official `postgres:17-alpine` ships it).

## Steps

```bash
TS=$(date -u +%Y%m%dT%H%M%SZ)
DEST="/var/backups/wordsmith"
mkdir -p "$DEST"

docker compose exec -T postgres \
  pg_dump -U wordsmith wordsmith \
  | gzip > "$DEST/wordsmith-$TS.sql.gz"
```

For deployments where the DB is external (not the compose `postgres`), substitute with a direct `pg_dump` against the DSN:

```bash
pg_dump "$DATABASE_URL" | gzip > "$DEST/wordsmith-$TS.sql.gz"
```

## Verify

```bash
ls -lh "$DEST" | tail -n 1
# Expect a non-zero-byte .sql.gz with today's timestamp.

gunzip -c "$DEST/wordsmith-$TS.sql.gz" | head -n 30
# Expect SET statements and CREATE TABLE statements at the top.
```

A health-check round-trip against the live API:

```bash
curl -s http://localhost:3000/api/health
# {"status":"ok","db":"ok"}
```

## Rollback

A backup is non-destructive. If the dump fails (zero bytes, truncated), delete the partial file and re-run.

## See also

- [Database restore](database-restore.md).
- [Maintenance.md](../../Maintenance.md) — the prior, authoritative ops notes.
