# AGENTS.md — WordSmith

Operational context for AI coding agents (Cursor, Aider, Claude Code, Codex, others). GitHub Copilot reads this *and* the richer ruleset in [.github/copilot-instructions.md](.github/copilot-instructions.md); when those two disagree, the path-scoped files in [.github/instructions/](.github/instructions/) win for files they match.

## Project overview

WordSmith is a TTRPG companion web app: players manage characters, GMs run parties and combat. It is an npm-workspaces monorepo with a React 19 + Vite + MUI 7 SPA, an Express 5 + Prisma + PostgreSQL REST API, and a small shared types package. Authentication is native email + password (bcrypt + JWT access tokens + rotating HttpOnly refresh cookies).

```text
packages/frontend   React 19 + Vite + MUI 7 SPA
packages/backend    Express 5 + Prisma + Postgres REST API
packages/shared     Cross-cutting type contracts
scripts/combat-sim  Monte Carlo balance simulator (TS CLI)
```

## Setup, build, test, lint

Prereqs: Node 22+, Docker, npm 10+.

```bash
npm install
docker compose up -d postgres
docker compose --profile dev up -d mailpit
npm -w @wordsmith/backend exec -- prisma migrate deploy
npm run dev                                  # frontend :5173 + backend :3000
```

```bash
npm run build                                # shared → backend → frontend
npm run lint                                 # frontend + backend ESLint
npm run test:unit                            # all packages: shared + backend (unit project) + frontend (vitest) + combat-sim
npm run test:integration                     # backend integration project (Postgres + Supertest)
npm run test:coverage                        # all packages with coverage reports (artifacts under each package's coverage/)
npm -w @wordsmith/backend run test           # backend: both unit + integration projects (matches CI test-backend-* jobs)
npm -w @wordsmith/backend run test:unit      # backend unit project only (fast, no DB)
npm -w @wordsmith/frontend run test          # playwright e2e
npm -w @wordsmith/frontend run test:unit     # frontend vitest (jsdom + RTL + MSW)
npm run combat-sim -- <args>                 # CLI balance sim
```

Mailpit captures dev email at <http://localhost:8025>. Use it to grab verification and password-reset tokens during local testing.

## Definition of done

Before reporting a task complete:

1. `npm run lint` passes.
2. `npm run build` passes.
3. Tests for the affected layer pass:
   - Pure logic / utils / services / lib / middleware: `npm run test:unit` (covers shared + backend unit + frontend vitest + combat-sim).
   - Backend route handlers / Prisma flows: `npm run test:integration` (requires Postgres).
   - UI flows: `npm -w @wordsmith/frontend run test` (Playwright e2e).
4. Coverage thresholds for the affected package must still pass (`npm run test:coverage`). Tier B/C ratchets are configured per-directory in each package's `vitest.config.ts` — do not silence them by widening exclusions.
5. Visual inspection in the browser when UI is involved (frontend at <http://localhost:5173>).
6. No new `any` types and no `console.log` left behind.

## Agent workflow

WordSmith keeps shared AI customization under [.github/](.github/): custom agents in `agents/`, path-scoped instructions in `instructions/`, reusable prompts in `prompts/`, and folder-based skills in `skills/<name>/SKILL.md`.

Agents use root `AI_Notes/` for local working notes, handoffs, plans, findings, and verification evidence. `AI_Notes/` is intentionally git ignored; do not commit generated task notes. Tracked note templates live under [.github/skills/ai-notes-workflow/assets/](.github/skills/ai-notes-workflow/assets/).

For code changes, the default process is TDD: create or update a failing test, verify the expected failure, implement the smallest change, then verify green tests and full quality gates. Planning, review, QA, security, documentation, and dependabot verification each have separate agents so no role marks another role's work complete.

## Repo-specific conventions

- Strict TypeScript across all packages — never widen with `any`.
- React: functional components + hooks only. No class components.
- Styling: MUI's `sx` prop or CSS Modules. Inline styles only for genuinely dynamic values.
- API contracts live in [packages/shared/src/apiContracts.ts](packages/shared/src/apiContracts.ts) and must stay in sync between frontend and backend.
- Game-rules logic in `packages/frontend/src/logic/` is framework-free — keep it pure and testable.
- Threat math is config-driven via [packages/frontend/src/data/threatConfig.json](packages/frontend/src/data/threatConfig.json). Do not hardcode threat values.
- Static monster data is in [packages/frontend/src/data/monsters/](packages/frontend/src/data/monsters/) and is consumed at build time by `scripts/generateBestiary.cjs`.
- Database migrations are immutable once committed — never edit a migration after merge.

## Path-scoped rule files

Always-on rules live here; agents must follow the matching files when editing inside their `applyTo` glob:

- [.github/instructions/typescript.instructions.md](.github/instructions/typescript.instructions.md)
- [.github/instructions/react-frontend.instructions.md](.github/instructions/react-frontend.instructions.md)
- [.github/instructions/backend-api.instructions.md](.github/instructions/backend-api.instructions.md)
- [.github/instructions/testing-tdd.instructions.md](.github/instructions/testing-tdd.instructions.md)
- [.github/instructions/security.instructions.md](.github/instructions/security.instructions.md)
- [.github/instructions/performance.instructions.md](.github/instructions/performance.instructions.md)
- [.github/instructions/documentation.instructions.md](.github/instructions/documentation.instructions.md)
- [.github/instructions/ai-notes.instructions.md](.github/instructions/ai-notes.instructions.md)
- [.github/instructions/customization.instructions.md](.github/instructions/customization.instructions.md)
- [.github/instructions/github-actions.instructions.md](.github/instructions/github-actions.instructions.md)
- [.github/instructions/prisma.instructions.md](.github/instructions/prisma.instructions.md)
- [.github/instructions/game-rules.instructions.md](.github/instructions/game-rules.instructions.md)

## Known gotchas

- `tsc -b` writes incremental build info; if a refactor confuses the type-checker, run `tsc -b --clean` from the package root.
- Vite dev proxies `/api/*` to <http://localhost:3000>. Override with `VITE_API_PROXY_TARGET` if running the backend elsewhere.
- The backend refuses to boot if `JWT_ACCESS_SECRET` or `JWT_REFRESH_SECRET` is shorter than 32 chars.
- The Vitest test DB **must** have `test` in its name — `tests/setup.ts` aborts otherwise to prevent wiping the dev DB.
- Refresh-token cookies are scoped to `/api/auth`; manual `curl` reproductions need `--cookie-jar`.
- Setting `AUTO_VERIFY_EMAIL=true` skips the verification email entirely; leave it `false` outside local dev.
- `make dev` now runs `prisma migrate deploy` and a dev-only seed that idempotently creates five loginable accounts (`test@test.test` … `test5@test.test`, password `TestPass123!`). The seed refuses to run when `NODE_ENV=production` and is separate from the e2e helper password (`e2e-test-password-1234`).
- `make WipeDB` drops the entire `pgdata` Docker volume — irreversible locally.

## Pointers into `docs/`

- [docs/index.md](docs/index.md) — landing page and map of all documentation.
- [docs/tutorials/getting-started.md](docs/tutorials/getting-started.md) — clone-to-running walkthrough.
- [docs/explanation/architecture.md](docs/explanation/architecture.md) — C4 diagrams + monorepo shape.
- [docs/reference/configuration.md](docs/reference/configuration.md) — every env var.
- [docs/reference/api/index.md](docs/reference/api/index.md) — REST API reference.
- [docs/reference/glossary.md](docs/reference/glossary.md) — domain vocabulary.
- [docs/runbooks/index.md](docs/runbooks/index.md) — operational procedures.
- [Maintenance.md](Maintenance.md) — backend ops notes (backups, secrets, mail, portraits).
