---
title: Getting started
summary: Clone the WordSmith repo, bring up Postgres + Mailpit, run the dev servers, and register your first user.
mode: tutorial
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Getting started

This tutorial walks you from a fresh clone to a running development environment with a verified user account. By the end you will have the SPA at <http://localhost:5173>, the API at <http://localhost:3000>, and a captured-mail inbox at <http://localhost:8025>.

## What you'll need

- **Node.js 22** or newer.
- **npm 10** or newer (ships with Node 22).
- **Docker** with `docker compose` v2.
- About 10 minutes.

## Step 1 — Clone and install

```bash
git clone https://github.com/<your-fork>/WordSmith.git
cd WordSmith
npm install
```

The single `npm install` installs every workspace ([ADR 0002](../adr/0002-monorepo-with-npm-workspaces.md)).

## Step 2 — Start Postgres and Mailpit

```bash
docker compose up -d postgres
docker compose --profile dev up -d mailpit
```

Expected output: two `Container … Started` lines. Confirm:

```bash
docker compose ps
# postgres   ... healthy
# mailpit    ... running
```

Mailpit's web UI is now at <http://localhost:8025>. Postgres listens on `localhost:5432`.

## Step 3 — Configure the backend

Copy the env template and edit it:

```bash
cp packages/backend/.env.example packages/backend/.env
```

Open `packages/backend/.env` and **change the JWT secrets** — the defaults will not let the backend boot:

```bash
JWT_ACCESS_SECRET=$(openssl rand -hex 64)
JWT_REFRESH_SECRET=$(openssl rand -hex 64)
```

(Run those `openssl` commands in your shell and paste the values into the file.)

Leave the rest of the defaults — they target the docker compose Postgres and Mailpit you just started.

## Step 4 — Apply database migrations

```bash
npm -w @wordsmith/backend exec -- prisma migrate deploy
```

Expected output: a list of applied migrations, ending with `No pending migrations` (on subsequent runs).

## Step 5 — Start the dev servers

```bash
npm run dev
```

This runs the backend on `:3000` and the frontend on `:5173` in parallel. You should see:

```text
[backend] WordSmith backend listening on http://localhost:3000
[frontend] ➜  Local:   http://localhost:5173/
```

Open <http://localhost:5173>.

## Step 6 — Register your first user

1. Click **Sign in**, then **Create an account**.
2. Fill in email, display name, and a password of at least 10 characters.
3. Submit. The UI tells you to check your email.

## Step 7 — Verify the email via Mailpit

Open <http://localhost:8025>. There should be one message *"Verify your WordSmith account"*. Open it and click the verification link — it opens `/account/verify?token=…` in the SPA and marks your account verified.

You should now be able to log in normally. Try creating a character at `/characters`.

## Shortcut — `make dev` with pre-seeded accounts

Instead of Steps 4–7, running `make dev` from the repo root brings up Postgres +
Mailpit, applies migrations, and idempotently seeds five ready-to-use dev
accounts before starting both servers. It prints a colored credentials table;
log in immediately with `test@test.test` / `TestPass123!` (the main account owns
a party with a fully fleshed-out character). Accounts `test2@test.test` …
`test5@test.test` share the same password. This seed is dev-only and refuses to
run when `NODE_ENV=production`.

## What's next

- [Create your first character](create-your-first-character.md) — the player walkthrough.
- [Run your first encounter as GM](run-your-first-encounter-as-gm.md) — the GM walkthrough.
- [Contributing your first change](contributing-your-first-change.md) — open a PR.

## Troubleshooting

| Symptom                                                  | Fix                                                                                       |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Backend exits with *"JWT_ACCESS_SECRET must be ≥32 chars"* | You skipped Step 3. Set both secrets in `packages/backend/.env`.                          |
| `prisma migrate deploy` errors with *"connection refused"* | Postgres container isn't up. `docker compose ps` → `docker compose up -d postgres`.       |
| No email arrives in Mailpit                              | Mailpit container isn't running with the dev profile. See [smtp-troubleshooting](../runbooks/smtp-troubleshooting.md). |
| Browser can't reach the SPA                              | A previous Vite session is still on `:5173`. Find and stop it, or change `--port`.        |
| Want to skip verification entirely in dev                | Set `AUTO_VERIFY_EMAIL=true` in `.env`, restart the backend. New users skip verification. |

## See also

- [Configuration reference](../reference/configuration.md).
- [CLI commands reference](../reference/cli-commands.md).
- [Architecture](../explanation/architecture.md).
