---
title: List or wipe users
summary: Inspect the user table on the dev DB or wipe it back to empty.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# List or wipe users

> [!WARNING]
> The wipe procedures on this page are **for local dev only**. They drop a Docker volume or the entire database. Never run them against production. For production user issues, see [incident: auth lockout](incident-auth-lockout.md).

## List users (any environment)

```bash
make ListUsers
```

Underneath, this runs:

```bash
docker compose exec -T postgres psql -U wordsmith -d wordsmith -P pager=off -c \
  'SELECT email, "displayName", ("emailVerifiedAt" IS NOT NULL) AS verified, "createdAt"
   FROM "User" ORDER BY "createdAt" DESC;'
```

Passwords are bcrypt hashes and cannot be recovered. Users seeded by the e2e helpers use the constant password `e2e-test-password-1234`.

## Wipe the dev database (local only)

```bash
make WipeDB
```

This:

1. Stops the `postgres` container.
2. Removes the `wordsmith_pgdata` Docker volume.
3. Restarts `postgres` clean.
4. Waits for `pg_isready`.
5. Runs `npm -w @wordsmith/backend run prisma:migrate` to re-apply every migration.

Result: empty `User`, `Character`, `Party`, `CombatSession`, `CustomMonster`, etc. The PortraitFile filesystem volume is **not** wiped — clear it separately if you also want a clean portrait state (see [portrait storage recovery](portrait-storage-recovery.md)).

## Verify

```bash
make ListUsers
# Empty result.

curl -s http://localhost:3000/api/health
# {"status":"ok","db":"ok"}
```

## Delete one user (any environment)

The supported user-facing path is `DELETE /api/auth/me` — the user deletes their own account, which cascades to characters, parties they created, preferences, custom monsters, etc.

For operator-initiated single-user deletion you can do it in psql; this is unusual and should only happen in response to a legitimate request:

```bash
docker compose exec -T postgres psql -U wordsmith -d wordsmith -c \
  "DELETE FROM \"User\" WHERE email = 'someone@example.com';"
```

The cascade rules in [data model](../reference/data-model.md) remove dependent rows automatically.

## See also

- [Database backup](database-backup.md) — always run before destructive operations.
- [Database restore](database-restore.md).
- [Incident: auth lockout](incident-auth-lockout.md).
