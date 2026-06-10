---
title: CLI commands reference
summary: Every npm script and make target across the WordSmith monorepo, with what it does and which workspace owns it.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# CLI commands reference

Sources: root [`package.json`](../../package.json), [`packages/backend/package.json`](../../packages/backend/package.json), [`packages/frontend/package.json`](../../packages/frontend/package.json), and [`makefile`](../../makefile).

## Root npm scripts

Run from the repo root.

| Command                | What it does                                                                                    |
| ---------------------- | ----------------------------------------------------------------------------------------------- |
| `npm run dev`          | Runs backend dev server and frontend dev server in parallel (`npm-run-all --parallel`).         |
| `npm run dev:backend`  | Backend only (`tsx watch` on `src/server.ts`, port 3000).                                       |
| `npm run dev:frontend` | Frontend only (Vite, port 5173).                                                                |
| `npm run build`        | Builds in dependency order: `@wordsmith/shared` → `@wordsmith/backend` → `@wordsmith/frontend`. |
| `npm run lint`         | Runs ESLint in `@wordsmith/frontend` and `@wordsmith/backend`.                                  |
| `npm run test`         | Backend Vitest suite then frontend Playwright suite.                                            |
| `npm run combat-sim`   | Executes `tsx scripts/combat-sim/main.ts`. Pass flags after `--`.                               |

## Backend npm scripts

Run with `npm -w @wordsmith/backend run <script>`.

| Command            | What it does                                                                                  |
| ------------------ | --------------------------------------------------------------------------------------------- |
| `dev`              | `tsx watch src/server.ts`. Hot-reloads on file change.                                        |
| `build`            | `prisma generate && tsc -b`. Emits to `dist/`.                                                |
| `start`            | `node dist/server.js`. Production entrypoint.                                                 |
| `lint`             | ESLint over the package.                                                                      |
| `test`             | `vitest run` — single-pass test run.                                                          |
| `test:watch`       | `vitest` interactive watch.                                                                   |
| `prisma:generate`  | Regenerates the Prisma client from `schema.prisma`.                                           |
| `prisma:migrate`   | `prisma migrate dev` — author a new migration locally.                                        |
| `prisma:deploy`    | `prisma migrate deploy` — apply pending migrations (CI/production).                           |
| `prisma:studio`    | Opens Prisma Studio at <http://localhost:5555>.                                               |

## Frontend npm scripts

Run with `npm -w @wordsmith/frontend run <script>`.

| Command             | What it does                                                                                          |
| ------------------- | ----------------------------------------------------------------------------------------------------- |
| `dev`               | Vite dev server with HMR.                                                                             |
| `build`             | Generates bestiary + rules markdown, then `tsc -b && vite build`.                                     |
| `preview`           | Serves the production build on port 4173.                                                             |
| `lint`              | ESLint over the package.                                                                              |
| `generate-bestiary` | `node scripts/generateBestiary.cjs` — rebuilds the static bestiary in `public/docs/bestiary/`.        |
| `generate-rules`    | `node scripts/processRulesTemplates.cjs && node scripts/generateRulesManifest.cjs`. Rules build step. |
| `test`              | `playwright test` — full e2e suite.                                                                   |
| `test:ui`           | `playwright test --ui` — interactive runner.                                                          |
| `test:debug`        | `playwright test --debug` — step through tests.                                                       |
| `test:report`       | Opens the last HTML report.                                                                           |

## Make targets

Run from the repo root.

| Target           | What it does                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------------ |
| `dev`            | Brings up Postgres + Mailpit, then runs backend and frontend dev servers (frontend bound to `0.0.0.0`). |
| `frontend-dev`   | Frontend dev server bound to `0.0.0.0` (LAN-accessible).                                               |
| `backend-dev`    | Backend dev server only.                                                                               |
| `setup`          | `npm install`.                                                                                         |
| `build`          | Delegates to `npm run build`.                                                                          |
| `beasts`         | Regenerates the bestiary (`generate-bestiary`).                                                        |
| `sim`            | Runs the combat simulator. Use `make sim ARGS="..."` to pass flags.                                    |
| `migrate`        | Authors a Prisma migration in dev mode.                                                                |
| `WipeDB`         | **Destructive.** Drops the `wordsmith_pgdata` Docker volume, recreates Postgres, re-applies migrations. |
| `ListUsers`      | `psql` query that prints email, displayName, verified flag, and createdAt for every user.              |
| `updateProd`     | `git pull origin main && docker compose down && docker compose build && docker compose up -d`.        |
| `docker-build`   | `docker compose build`.                                                                                |
| `docker-up`      | `docker compose up -d`.                                                                                |
| `docker-down`    | `docker compose down`.                                                                                 |
| `docker-logs`    | `docker compose logs -f`.                                                                              |
| `docker-restart` | `docker-down` then `docker-up`.                                                                        |

## Examples

```bash
# Start a full local dev environment in one command
make dev

# Apply migrations in production
npm -w @wordsmith/backend run prisma:deploy

# Sweep monster defense values to find the 50% win-rate point
npm run combat-sim -- -c ./party/ -g E -n 2 --sweep defense --sweep-min 30 --sweep-max 60

# Reset local DB after schema changes
make WipeDB
```

## See also

- [how-to/run-the-combat-simulator.md](../how-to/run-the-combat-simulator.md)
- [how-to/add-a-prisma-migration.md](../how-to/add-a-prisma-migration.md)
- [runbooks/index.md](../runbooks/index.md)
