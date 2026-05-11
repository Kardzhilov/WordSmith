# WordSmith

WordSmith is a TTRPG companion web app built as an npm-workspaces monorepo.

```
packages/
  frontend/   React 19 + Vite + MUI 7 SPA (Drive-backed and API-backed)
  backend/    Express + Prisma + Postgres REST API + native auth
  shared/     Cross-cutting type contracts (consumed by both)
```

## Quick start (development)

Prereqs: Node 22+, Docker.

```sh
npm install            # installs all workspaces
docker compose up -d postgres
docker compose --profile dev up -d mailpit  # captured SMTP UI at http://localhost:8025

# Apply DB migrations
npm -w @wordsmith/backend exec -- prisma migrate deploy

# Start backend (http://localhost:3000) and frontend (http://localhost:5173) in two shells
npm -w @wordsmith/backend run dev
npm -w @wordsmith/frontend run dev
```

The Vite dev server proxies `/api/*` to `http://localhost:3000` automatically (override
with `VITE_API_PROXY_TARGET`).

### Authentication modes

WordSmith Phase 1 supports two parallel auth backends:

- **Google + Drive** (legacy): `/login` — character/party data is read/written via Drive.
- **Native (email + password)**: `/account/login`, `/account/register` — data lives in
  Postgres via the REST API. Verification & password-reset emails go through Mailpit
  in dev (open http://localhost:8025 to grab tokens).

Existing Google-Drive users keep their data; once the migration UI ships in a future
phase, they can opt-in to copy their Drive contents into Postgres via
`POST /api/auth/migrate`.

## Build / lint / test

```sh
npm run build                       # builds shared, backend, frontend
npm -w @wordsmith/backend run test  # vitest + supertest integration suite
npm -w @wordsmith/frontend run lint
npm -w @wordsmith/backend run lint
```

## Environment files

- `packages/frontend/.env` — non-sensitive frontend vars
- `packages/frontend/.secrets` — Google API keys (git-ignored)
- `packages/backend/.env` — DATABASE_URL, JWT secrets, SMTP config (git-ignored)

See `packages/backend/.env.example` for the full backend variable list.

## Docs

- [Maintenance.md](Maintenance.md) — operational notes, backups, secret rotation.
- [`plan/architecture-decisions.md`](plan/architecture-decisions.md) — design rationale.

## License

This project is licensed under the Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License (CC BY-NC-SA 4.0). 

This means you are free to:
- Share — copy and redistribute the material in any medium or format
- Adapt — remix, transform, and build upon the material

Under the following conditions:
- Attribution — You must give appropriate credit, provide a link to the license, and indicate if changes were made.
- NonCommercial — You may not use the material for commercial purposes.
- ShareAlike — If you remix, transform, or build upon the material, you must distribute your contributions under the same license as the original.

For more details, see the [LICENSE](./LICENSE) file or visit [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
