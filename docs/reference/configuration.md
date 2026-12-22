---
title: Configuration reference
summary: Every backend and frontend environment variable, with type, default, and effect.
mode: reference
status: stable
last_updated: 2026-12-22
owners: [wordsmith-maintainers]
---

# Configuration reference

WordSmith reads configuration from environment variables. The backend validates its env at boot via [`packages/backend/src/config/env.ts`](../../packages/backend/src/config/env.ts) using Zod and refuses to start if anything is missing or malformed. The frontend reads `VITE_*` vars at build time.

## Backend variables

Source of truth: [`packages/backend/src/config/env.ts`](../../packages/backend/src/config/env.ts) and [`packages/backend/.env.example`](../../packages/backend/.env.example). Place values in `packages/backend/.env` (git-ignored) for local dev, or supply them via `env_file:` in `docker-compose.yml` for containers.

Docker images never contain these values: `.dockerignore` excludes every `.env` file except `.env.example`, so a container started without settings exits with an error. When you add a variable, add it to `.env.example` with a fake value.

### Runtime

| Variable    | Default         | Required | Description                                                                                                                  |
| ----------- | --------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`  | `development`   | no       | One of `development`, `test`, `production`. Affects logging and the test setup guard.                                        |
| `PORT`      | `3000`          | no       | TCP port the Express server binds.                                                                                           |

### Database

| Variable             | Default | Required          | Description                                                                                                              |
| -------------------- | ------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `DATABASE_URL`       | —       | yes               | PostgreSQL DSN (e.g. `postgresql://wordsmith:wordsmith@localhost:5432/wordsmith`). Consumed by Prisma.                    |
| `TEST_DATABASE_URL`  | —       | only for vitest   | Alternate DSN used by the test suite. Database name **must** contain the substring `test` or [`tests/setup.ts`](../../packages/backend/tests/setup.ts) aborts. |

### Authentication

| Variable                  | Default       | Required | Description                                                                                                  |
| ------------------------- | ------------- | -------- | ------------------------------------------------------------------------------------------------------------ |
| `JWT_ACCESS_SECRET`       | —             | yes      | HS256 signing key for access tokens. Must be ≥ 32 chars. Generate with `openssl rand -hex 64`.               |
| `JWT_REFRESH_SECRET`      | —             | yes      | HS256 signing key for refresh tokens. Must be ≥ 32 chars and different from `JWT_ACCESS_SECRET`.             |
| `JWT_ACCESS_TTL_SECONDS`  | `900`         | no       | Access-token lifetime (15 min).                                                                              |
| `JWT_REFRESH_TTL_SECONDS` | `604800`      | no       | Refresh-token lifetime (7 days).                                                                             |
| `AUTO_VERIFY_EMAIL`       | `false`       | no       | If `true`, new registrations are marked verified and no verification email is sent. Local dev only.          |

> **Dev seed:** `make dev` runs a dev-only seed ([`packages/backend/prisma/seed-dev.ts`](../../packages/backend/prisma/seed-dev.ts)) that idempotently creates five loginable accounts (`test@test.test` … `test5@test.test`, password `TestPass123!`). It sets `emailVerifiedAt` directly (independent of `AUTO_VERIFY_EMAIL`) and **refuses to run when `NODE_ENV=production`**.

### CORS and origins

| Variable          | Default | Required | Description                                                                                |
| ----------------- | ------- | -------- | ------------------------------------------------------------------------------------------ |
| `FRONTEND_ORIGIN` | —       | yes      | Allowed CORS origin (e.g. `http://localhost:5173`). Used by the `cors` middleware.         |
| `PUBLIC_BASE_URL` | —       | yes      | Public URL of the backend used in email links (e.g. `https://api.wordsmith.example.com`). |

### Cookies

| Variable        | Default | Required | Description                                                                            |
| --------------- | ------- | -------- | -------------------------------------------------------------------------------------- |
| `COOKIE_SECURE` | `false` | no       | `true` to mark refresh cookies `Secure`. Set in production behind HTTPS.               |
| `COOKIE_DOMAIN` | —       | no       | Domain attribute for the refresh cookie. Leave blank to default to the request host.   |

### Email

| Variable      | Default                                  | Required | Description                                                            |
| ------------- | ---------------------------------------- | -------- | ---------------------------------------------------------------------- |
| `SMTP_HOST`   | —                                        | yes      | SMTP server hostname. Use `localhost` with Mailpit in dev.             |
| `SMTP_PORT`   | `1025`                                   | no       | SMTP server port. Mailpit listens on `1025`; production typically `587`. |
| `SMTP_USER`   | `""`                                     | no       | SMTP auth username.                                                    |
| `SMTP_PASS`   | `""`                                     | no       | SMTP auth password.                                                    |
| `SMTP_FROM`   | `WordSmith <noreply@wordsmith.local>`    | no       | `From:` header on outgoing email.                                      |
| `SMTP_SECURE` | `false`                                  | no       | `true` to use implicit TLS (port 465).                                 |

### Storage

| Variable               | Default                  | Required | Description                                                                          |
| ---------------------- | ------------------------ | -------- | ------------------------------------------------------------------------------------ |
| `PORTRAIT_STORAGE_DIR` | `/app/storage/portraits` | no       | Filesystem directory where portrait WebP files are written. Mounted as a Docker volume in production. |

### Rate limiting

| Variable                | Default              | Required | Description                                                  |
| ----------------------- | -------------------- | -------- | ------------------------------------------------------------ |
| `RATE_LIMIT_WINDOW_MS`  | `900000` (15 min)    | no       | Window for both global and auth limiters.                    |
| `RATE_LIMIT_GLOBAL_MAX` | `300`                | no       | Max requests per window per IP across `/api/*`.              |
| `RATE_LIMIT_AUTH_MAX`   | `100`                | no       | Max requests per window per IP+identifier across `/api/auth/*`. |

`POST /api/auth/forgot-password` and `POST /api/auth/resend-verification` carry an additional 5-per-hour limit hard-coded in [`rateLimit.ts`](../../packages/backend/src/middleware/rateLimit.ts).

## Frontend variables

Source: [`packages/frontend/vite.config.ts`](../../packages/frontend/vite.config.ts) and `packages/frontend/.env`. Vite only exposes vars prefixed with `VITE_` to the client bundle.

**Never give a secret a `VITE_` name.** Those values end up in the JavaScript every visitor downloads. Docker builds ignore `packages/frontend/.env` and `.secrets`, so the published frontend image always uses the defaults below.

| Variable                | Default | Required | Description                                                                                              |
| ----------------------- | ------- | -------- | -------------------------------------------------------------------------------------------------------- |
| `VITE_API_BASE`         | `/api`  | no       | Base path for all backend requests issued by [`apiClient.ts`](../../packages/frontend/src/services/apiClient.ts). |
| `VITE_API_PROXY_TARGET` | `http://localhost:3000` | no | Used only by the dev server: target the Vite proxy forwards `/api/*` calls to.                           |

## Docker compose variables

Source: [`docker-compose.yml`](../../docker-compose.yml). Set these in the shell or a `.env` next to the compose file when running `docker compose up`.

| Variable                | Default      | Description                                                  |
| ----------------------- | ------------ | ------------------------------------------------------------ |
| `POSTGRES_USER`         | `wordsmith`  | Postgres role.                                               |
| `POSTGRES_PASSWORD`     | `wordsmith`  | Postgres password (override in production).                  |
| `POSTGRES_DB`           | `wordsmith`  | Database name.                                               |
| `POSTGRES_PORT`         | `5432`       | Host-side Postgres port.                                     |
| `MAILPIT_SMTP_PORT`     | `1025`       | Host-side Mailpit SMTP port.                                 |
| `MAILPIT_UI_PORT`       | `8025`       | Host-side Mailpit web UI port.                               |
| `PORT`                  | `8080`       | Host-side port for the frontend container.                   |

## Verifying configuration

```bash
npm -w @wordsmith/backend run dev
```

If a required variable is missing or invalid, the backend logs `Invalid backend environment variables:` followed by a list of failures and exits non-zero.

## See also

- [tutorials/getting-started.md](../tutorials/getting-started.md)
- [explanation/authentication.md](../explanation/authentication.md)
- [runbooks/jwt-secret-rotation.md](../runbooks/jwt-secret-rotation.md)
