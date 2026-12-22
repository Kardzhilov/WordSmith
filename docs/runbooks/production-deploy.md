---
title: Deploy to production
summary: Pull, rebuild, and restart the WordSmith stack with post-deploy smoke checks.
mode: reference
status: stable
last_updated: 2026-12-22
owners: [wordsmith-maintainers]
---

# Deploy to production

> **wordsmithrpg.com does not use the build steps below.** It runs the published images, see [Publishing release images](#publishing-release-images). Do not run `make updateProd` there. The steps apply to a server that builds from a git checkout.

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

Every merge to `main` that passes CI is released automatically. [`publish-images.yml`](../../.github/workflows/publish-images.yml) raises the last version number, creates the tag and a GitHub Release, and pushes `ghcr.io/kardzhilov/wordsmith-backend:<version>` and `ghcr.io/kardzhilov/wordsmith-frontend:<version>`. Merges that land close together can end up in one release.

For a minor or major version, push the tag yourself once CI is green on `main`. Automatic releases continue from there:

```bash
git tag v1.1.0 && git push origin v1.1.0
# publishes both images with the tag 1.1.0; the next merge becomes 1.1.1
```

If a run fails, use **Re-run failed jobs** on it. A re-run finishes the same version.

The images contain no settings, and the workflow refuses to push one that contains a `.env` or `.secrets` file. Both packages are public: anyone can pull them without logging in, and the backend image includes the backend source code. GitHub does not allow a public package to be made private again.

Publishing does not deploy. Production runs a fixed version, and changes when the Renovate PR for the new version is merged in the infrastructure repo.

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
