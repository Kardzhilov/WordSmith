---
title: Rotate JWT secrets
summary: Swap JWT_ACCESS_SECRET and JWT_REFRESH_SECRET on a running backend; effect on existing sessions.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Rotate JWT secrets

## When to run

- On a fixed schedule (Maintenance.md recommends quarterly).
- Immediately after a suspected secret leak.
- After a host compromise or before publishing a previously-private repo.

## Prerequisites

- Shell access to the backend host or the deployment system.
- Ability to restart the backend container.
- A maintenance window: rotation **invalidates every active session**.

## What rotation does to users

| Secret                  | Effect of rotation                                                                 |
| ----------------------- | ---------------------------------------------------------------------------------- |
| `JWT_ACCESS_SECRET`     | Existing access tokens fail signature verification on the next request → `401`. The frontend's auto-refresh kicks in; if `JWT_REFRESH_SECRET` is unchanged, users get new access tokens silently. |
| `JWT_REFRESH_SECRET`    | Existing refresh cookies fail signature verification → `401` on `/auth/refresh`. Every user must log in again. |
| **Both at once**        | Every session terminates. Users must log in again. (This is the default rotation case.) |

## Steps

### 1. Generate new secrets

```bash
openssl rand -hex 64
openssl rand -hex 64
```

Each must be ≥ 32 chars (Zod enforces it at boot).

### 2. Update the environment

For docker compose deployments, edit `packages/backend/.env` (or whatever secret store backs the container) and set:

```bash
JWT_ACCESS_SECRET=<new value>
JWT_REFRESH_SECRET=<new value>
```

### 3. Restart the backend

```bash
docker compose up -d --force-recreate backend
# or
docker compose restart backend
```

The backend refuses to boot if either secret is missing or shorter than 32 chars.

### 4. (Optional) Revoke all refresh tokens proactively

If you want to be explicit (the rotation already invalidates them on first use):

```bash
docker compose exec -T postgres psql -U wordsmith -d wordsmith -c \
  'UPDATE "RefreshToken" SET "revokedAt" = NOW() WHERE "revokedAt" IS NULL;'
```

## Verify

```bash
curl -s http://localhost:3000/api/health
# {"status":"ok","db":"ok"}

# A pre-rotation access token should now fail
curl -s -H "Authorization: Bearer <old-token>" http://localhost:3000/api/auth/me
# {"error":{"code":"UNAUTHORIZED","message":"Invalid or expired access token"}}

# Logging in fresh should succeed and return a new accessToken
```

## Rollback

If you discover the new secrets were entered incorrectly:

1. Restore the previous values in the env.
2. Restart the backend.

Sessions that had already been forced to re-login will remain logged out, but new logins will work.

## Staged rotation (advanced)

If a "no-downtime" rotation is required, the supported pattern is:

1. Add the new `JWT_REFRESH_SECRET` as an *additional* accepted secret in code (requires a small middleware change — not currently supported out-of-the-box).
2. Switch issuance to the new secret.
3. Drain the old secret over the refresh-token TTL (default 7 days).

This is not currently wired into the backend. The default playbook is the single-step rotation above with a maintenance window.

## See also

- [Authentication](../explanation/authentication.md).
- [Configuration reference — Authentication](../reference/configuration.md#authentication).
- [Maintenance.md](../../Maintenance.md).
