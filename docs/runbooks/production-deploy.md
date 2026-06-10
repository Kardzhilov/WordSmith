---
title: Deploy to production
summary: Pull, rebuild, and restart the WordSmith stack with post-deploy smoke checks.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Deploy to production

## When to run

- After every merge to `main` that includes shippable changes.
- After applying configuration changes in `packages/backend/.env`.

## Prerequisites

- SSH access to the production host.
- A current [backup](database-backup.md) if any migrations are part of the release.
- An open browser tab on the public URL for smoke testing.

## Steps

### 1. Pre-deploy backup (if migrations are pending)

```bash
# from a CI/CD step or operator shell
docker compose exec -T postgres pg_dump -U wordsmith wordsmith \
  | gzip > /var/backups/wordsmith/pre-deploy-$(date -u +%Y%m%dT%H%M%SZ).sql.gz
```

### 2. Pull, rebuild, redeploy

The shortcut from [makefile](../../makefile):

```bash
make updateProd
# git pull origin main && docker compose down && docker compose build && docker compose up -d
```

Or expanded:

```bash
git pull origin main
docker compose build
docker compose down
docker compose up -d
```

### 3. Apply pending migrations

```bash
docker compose exec backend npm run prisma:deploy
```

See [database migrate](database-migrate.md) for the full procedure.

### 4. Post-deploy smoke tests

```bash
# Backend health
curl -s https://api.wordsmith.example.com/api/health
# {"status":"ok","db":"ok"}

# Frontend asset
curl -sI https://wordsmith.example.com/ | head -n 5
# Expect 200 OK and Content-Type: text/html

# Login round-trip with a known account
TOKEN=$(curl -s -X POST -H 'Content-Type: application/json' \
  -d '{"email":"smoke@example.com","password":"..."}' \
  https://api.wordsmith.example.com/api/auth/login | jq -r .accessToken)
curl -s -H "Authorization: Bearer $TOKEN" \
  https://api.wordsmith.example.com/api/auth/me
# JSON with the user's id, email, displayName, emailVerified
```

Open the public URL in a browser, log in, load `/characters`, confirm the character list renders without errors.

## Rollback

If the smoke tests fail:

```bash
git checkout <previous-good-commit>
docker compose down
docker compose build
docker compose up -d
```

If the failure is database-related and a migration ran, also [restore](database-restore.md) from the pre-deploy backup.

## See also

- [Database migrate](database-migrate.md).
- [Database backup](database-backup.md).
- [Database restore](database-restore.md).
- [Maintenance.md](../../Maintenance.md).
- [CLI commands reference — Docker](../reference/cli-commands.md#docker-production).
