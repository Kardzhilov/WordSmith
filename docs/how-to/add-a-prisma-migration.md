---
title: Add a Prisma migration
summary: Edit schema.prisma, generate a migration, commit it, and update consumers.
mode: how-to
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Add a Prisma migration

## Before you start

- Postgres is running locally (`docker compose up -d postgres`).
- `DATABASE_URL` points at the dev DB.
- You have a [backup](../runbooks/database-backup.md) if your dev DB has data you care about.

## 1. Edit the schema

Edit [`packages/backend/prisma/schema.prisma`](../../packages/backend/prisma/schema.prisma). Add or modify a model, add an index, add a column with a default, etc.

Conventions:

- UUID primary keys: `id String @id @default(uuid()) @db.Uuid`.
- Cascade on user deletion: `user User @relation(fields: [userId], references: [id], onDelete: Cascade)`.
- Add an `@@index` on every column you expect to filter by.

## 2. Generate the migration

```bash
npm -w @wordsmith/backend run prisma:migrate
```

Prisma prompts for a migration name. Use a short kebab-case slug (e.g. `add-foo-table`). Prisma writes a new folder under `packages/backend/prisma/migrations/<ts>_<name>/` containing one SQL file.

Inspect the generated SQL. If it does something destructive (drops a column, renames a table), check carefully.

## 3. Update the Prisma client

The migration command regenerates the client automatically. If you need to regenerate manually:

```bash
npm -w @wordsmith/backend run prisma:generate
```

## 4. Update consumers

- **Route handlers** that read or write the changed model — fields are now type-checked.
- **Tests** that seed or assert against the model.
- **API reference docs** if the wire shape changed: [data-model.md](../reference/data-model.md), the relevant page in [reference/api/](../reference/api/).
- **`@wordsmith/shared`** if a new type crosses the wire.

## 5. Run lint, build, test

```bash
npm -w @wordsmith/backend run lint
npm -w @wordsmith/backend run build
npm -w @wordsmith/backend run test
```

The build will fail loudly if a route handler uses a field the new schema removed.

## 6. Commit

Commit `schema.prisma` and the new `migrations/` folder together. **Never edit a committed migration** — Prisma fingerprints them and a checksum mismatch breaks deploys.

If you need to "undo" a committed migration, add a *new* migration that reverses the change.

## 7. Apply in dev / staging / prod

Local dev pulled the migration via `prisma:migrate`. For staging and production:

```bash
npm -w @wordsmith/backend run prisma:deploy
```

See [runbook: database migrate](../runbooks/database-migrate.md) for the full deploy procedure.

## See also

- [Data model reference](../reference/data-model.md).
- [Runbook: database migrate](../runbooks/database-migrate.md).
- [How-to: add a new API endpoint](add-a-new-api-endpoint.md).
- [ADR 0003](../adr/0003-postgresql-via-prisma-orm.md).
