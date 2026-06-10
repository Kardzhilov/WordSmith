---
title: Restore the database from a dump
summary: Restore a previously taken pg_dump backup into a fresh or existing WordSmith database.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Restore the database from a dump

## When to run

- Recovering from data loss or corruption.
- Standing up a staging environment from a production snapshot.
- After a botched migration where rollback is not feasible.

> [!WARNING]
> Restore replaces the contents of the target database. Take a fresh [backup](database-backup.md) of the target first if there is *any* useful state in it.

## Prerequisites

- The dump file (e.g. `wordsmith-20260610T000000Z.sql.gz`).
- The same major version of PostgreSQL the dump was taken from (`postgres:17-alpine`).
- App downtime is recommended: stop the backend container before the restore to prevent partial writes.

## Steps

### 1. Stop the backend

```bash
docker compose stop backend
```

### 2. Drop and recreate the target database

```bash
docker compose exec -T postgres psql -U wordsmith -d postgres -c \
  'DROP DATABASE IF EXISTS wordsmith; CREATE DATABASE wordsmith;'
```

### 3. Restore the dump

```bash
gunzip -c /var/backups/wordsmith/wordsmith-<TS>.sql.gz \
  | docker compose exec -T postgres psql -U wordsmith -d wordsmith
```

Watch for `ERROR:` lines in the output. A few `WARNING` lines about extensions are expected.

### 4. Restart the backend

```bash
docker compose up -d backend
```

## Verify

```bash
curl -s http://localhost:3000/api/health
# {"status":"ok","db":"ok"}

docker compose exec -T postgres psql -U wordsmith -d wordsmith -c \
  'SELECT count(*) FROM "User"; SELECT count(*) FROM "Character";'
# Counts should match the snapshot you restored.
```

Log in to the app with a known account; load `/characters` and confirm characters appear with the expected state.

## Rollback

A restore is destructive. There is no in-place rollback. The recovery path is:

1. Stop the backend again.
2. Restore an earlier snapshot.

This is why the runbook recommends a fresh backup of the target before starting.

## See also

- [Database backup](database-backup.md).
- [Maintenance.md](../../Maintenance.md).
- [Database migrate](database-migrate.md).
