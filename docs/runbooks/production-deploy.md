---
title: Deploy to production
summary: Pull, rebuild, and restart the WordSmith stack with post-deploy smoke checks.
mode: reference
status: stable
last_updated: 2026-12-22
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

## Publishing release images

Pushing a version tag runs [`publish-images.yml`](../../.github/workflows/publish-images.yml), which builds the backend and frontend images and pushes them to GHCR as `ghcr.io/kardzhilov/wordsmith-backend:<version>` and `ghcr.io/kardzhilov/wordsmith-frontend:<version>`. Once CI is green on `main`:

```bash
git tag v1.0.0 && git push origin v1.0.0
# publishes both images with the tag 1.0.0
```

The images contain no settings, and the workflow refuses to push one that contains a `.env` or `.secrets` file. Both packages are public: anyone can pull them without logging in, and the backend image includes the backend source code. GitHub does not allow a public package to be made private again.

Publishing does not deploy. The steps above still build on the server.

**Never push an image built before 2026-12-22.** Older backend images contain the `packages/backend/.env` of the machine that built them.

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
- [Configuration reference](../reference/configuration.md).
- [CLI commands reference — Docker](../reference/cli-commands.md#docker-production).
