---
title: Apply database migrations
summary: Apply pending Prisma migrations against a running PostgreSQL instance, with verification and rollback guidance.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Apply database migrations

## When to run

- On every release that includes new files under `packages/backend/prisma/migrations/`.
- After [restoring](database-restore.md) into a database older than the current migration head.

## Prerequisites

- `DATABASE_URL` points at the target database.
- A current [backup](database-backup.md) — Prisma migrations are not transactional across statements that include DDL.
- For production, schedule a brief write-pause if a migration rewrites large tables.

## Steps

### Local dev — author a new migration

```bash
npm -w @wordsmith/backend run prisma:migrate
# prompts for a migration name, generates files under prisma/migrations/<ts>_<name>/
```

Inspect the generated SQL before committing.

### Apply pending migrations — staging / prod

```bash
npm -w @wordsmith/backend run prisma:deploy
# or, in a container:
docker compose exec backend npm run prisma:deploy
```

`prisma migrate deploy` is the production-safe mode — it does **not** prompt and does **not** drop data.

## Verify

```bash
docker compose exec -T postgres psql -U wordsmith -d wordsmith -c \
  'SELECT migration_name, finished_at FROM _prisma_migrations ORDER BY finished_at DESC LIMIT 5;'
# Expect the new migration to appear with finished_at set.

curl -s http://localhost:3000/api/health
# {"status":"ok","db":"ok"}
```

Smoke-test the routes most affected by the migration (e.g. create a row in the new table via the API).

## Rollback

Prisma does not generate down-migrations. The rollback path is:

1. Stop the backend.
2. [Restore the database](database-restore.md) from the pre-migration backup.
3. Revert the migration commit; redeploy the previous backend version.

For non-destructive migrations (added columns with defaults, added tables) it is often safer to leave the new schema in place and roll the backend code back; the older code will ignore the new columns.

## See also

- [Database backup](database-backup.md).
- [Database restore](database-restore.md).
- [How-to: add a Prisma migration](../how-to/add-a-prisma-migration.md).
