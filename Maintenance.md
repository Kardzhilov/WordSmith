
## Backend operations (Phase 1)

The native auth backend lives in `packages/backend/`. Backed by PostgreSQL via Prisma.

### Database

- Connection string is set via `DATABASE_URL` in `packages/backend/.env`.
- Apply pending migrations: `npm -w @wordsmith/backend exec -- prisma migrate deploy`.
- Author a new migration during dev:
  `npm -w @wordsmith/backend exec -- prisma migrate dev --name <slug>`.
- Reset the dev DB: `npm -w @wordsmith/backend exec -- prisma migrate reset` (DROPS ALL DATA).
- Backups: `docker compose exec postgres pg_dump -U wordsmith wordsmith > dump.sql`.
  Restore with `cat dump.sql | docker compose exec -T postgres psql -U wordsmith -d wordsmith`.
  The Postgres data lives in the `pgdata` named volume.

### Secrets

`packages/backend/.env` must define:

| Var | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres DSN |
| `JWT_ACCESS_SECRET` | HS256 signing key for access tokens (rotate by setting a new value and restarting; existing access tokens expire in 15 min) |
| `JWT_REFRESH_SECRET` | HS256 signing key for refresh tokens (rotating invalidates all sessions; users must log in again) |
| `FRONTEND_ORIGIN` | Allowed CORS origin |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Outgoing email |
| `RATE_LIMIT_AUTH_MAX`, `RATE_LIMIT_AUTH_WINDOW_MS` | `/api/auth/*` throttle |
| `PORTRAITS_DIR` | Filesystem path for character portrait uploads |

Rotate JWT secrets quarterly and after any suspected leak. Refresh tokens are tracked
in the `RefreshToken` table — to force-revoke a single user's sessions, delete their rows.

### Email (dev)

Mailpit container captures all outgoing email at http://localhost:8025; use it during
local development to grab verification & reset tokens.

### Portraits

Uploaded portraits are stored on the backend filesystem under `PORTRAITS_DIR`
(mounted as the `portraits` Docker volume in production). Back them up alongside
the Postgres dump.
