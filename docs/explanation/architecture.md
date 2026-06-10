---
title: Architecture
summary: Monorepo shape, C4 Context and Container diagrams, deployment topology, and known cross-cutting inconsistencies.
mode: explanation
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Architecture

WordSmith is a single-tenant TTRPG companion app: one React SPA, one Express API, one Postgres database, and an SMTP relay for transactional email. The codebase is organised as an npm-workspaces monorepo so frontend, backend, and a thin shared types package can evolve together without publishing.

## System context

```mermaid
C4Context
    title System Context — WordSmith
    Person(player, "Player", "Manages a character")
    Person(gm, "Game Master", "Runs a party, runs combat")
    System(ws, "WordSmith", "TTRPG companion web app")
    System_Ext(db, "PostgreSQL", "Primary data store")
    System_Ext(smtp, "SMTP relay", "Verification & reset email")
    Rel(player, ws, "Manages characters, joins parties")
    Rel(gm, ws, "Manages party, NPCs, runs combat")
    Rel(ws, db, "Reads/writes domain state (Prisma)")
    Rel(ws, smtp, "Sends transactional email (nodemailer)")
```

## Containers

```mermaid
C4Container
    title Container Diagram — WordSmith
    Person(user, "User", "Player or GM")
    System_Boundary(ws, "WordSmith") {
      Container(spa, "Frontend SPA", "React 19 + Vite + MUI 7", "Static bundle served at :8080 (prod) / :5173 (dev)")
      Container(api, "Backend API", "Express 5 + TypeScript", "REST under /api on :3000")
      ContainerDb(pg, "PostgreSQL 17", "Database", "via Prisma 7")
      Container(mail, "Mailpit (dev)", "SMTP + UI :8025", "Captures dev email")
      Container(portraits, "Portrait volume", "Filesystem", "PORTRAIT_STORAGE_DIR; named volume in prod")
    }
    System_Ext(smtp_prod, "SMTP relay (prod)", "Outgoing email")
    Rel(user, spa, "HTTPS")
    Rel(spa, api, "fetch('/api/*')")
    Rel(api, pg, "Prisma client")
    Rel(api, mail, "Dev only")
    Rel(api, smtp_prod, "Prod only")
    Rel(api, portraits, "fs read/write")
```

## Monorepo layout

```text
packages/
├── frontend/   React 19 + Vite + MUI 7 SPA (apiClient, contexts, components)
├── backend/    Express 5 REST API (routes, services, prisma)
└── shared/     @wordsmith/shared — runtime-free types crossing the wire
scripts/
└── combat-sim/ Monte Carlo balance simulator (TS CLI)
```

- **Frontend** holds all UI, game-rules logic (`src/logic/`), and static data (`src/data/`). It calls the backend exclusively through [`apiClient.ts`](../../packages/frontend/src/services/apiClient.ts).
- **Backend** holds Express, Prisma, and the auth/service layer. It treats most character/party JSON columns as opaque to keep the surface narrow.
- **Shared** holds wire-level types: `AuthUser`, `SessionResponse`, `CharacterReviewRequest`, error envelopes. Imported by both frontend and backend (`@wordsmith/shared`). No runtime imports.
- **scripts/combat-sim** is a standalone TypeScript CLI invoked via `npm run combat-sim`. It re-uses combat data and the threat config from the frontend.

## Communication

- Browser → backend through `/api/*`. Vite proxies in dev (`VITE_API_PROXY_TARGET`, default `http://localhost:3000`); same-origin in production behind the frontend container.
- All non-multipart requests are JSON. Multipart is used only for `POST /api/portraits/:id`.
- Authentication uses a short-lived JWT access token (Authorization header, in-memory in the SPA) and a rotating HttpOnly refresh cookie scoped to `/api/auth`. See [authentication](authentication.md).

## Deployment

`docker-compose.yml` defines four services: `postgres`, `mailpit` (dev profile), `backend`, `frontend`. The frontend container serves the static Vite build on port 8080; the backend listens internally on 3000 and is fronted by the frontend container (or a reverse proxy in real deployments). Two named volumes persist state: `pgdata` for Postgres and `portraits` for character images.

## Game-rules logic placement

Game-rules logic lives in [`packages/frontend/src/logic/`](../../packages/frontend/src/logic/) and is intentionally **framework-free** — no React, no MUI imports. This makes it testable in isolation, re-usable from `scripts/combat-sim`, and a candidate to move into `packages/shared` if the backend ever needs to validate game-rules operations.

Notable modules:

- [`characterMigration.ts`](../../packages/frontend/src/logic/characterMigration.ts) — schemaVersion-keyed migrations on character documents.
- [`partyRankUp.ts`](../../packages/frontend/src/logic/partyRankUp.ts) — party rank advancement.
- [`utils/threatCalculation.ts`](../../packages/frontend/src/logic/utils/threatCalculation.ts) — the threat formula. CJS twin exists for the bestiary generator.
- [`combat/actionCount.ts`](../../packages/frontend/src/logic/combat/actionCount.ts) — stamina-to-action mapping.

## Static data placement

Game data (bestiary, species, leveling, threat weights, combat datasets) lives under [`packages/frontend/src/data/`](../../packages/frontend/src/data/) and is bundled into the SPA. The bestiary is also compiled into static markdown by [`generateBestiary.cjs`](../../packages/frontend/scripts/generateBestiary.cjs) at build time. See [bestiary generation](bestiary-generation.md).

## Known inconsistencies

Two areas worth documenting explicitly, since they are visible in the codebase:

- **Campaign storage split.** A `Campaign` Prisma model and `/api/campaigns` router exist and are wired into the data model, but the GM Notes UI ([`NotesSubPage.tsx`](../../packages/frontend/src/components/GameMasterComponents/NotesSubPage.tsx)) and the helper in [`campaignUtils.ts`](../../packages/frontend/src/logic/utils/campaignUtils.ts) keep some campaign content in browser local storage. Until the migration is finished, data created in the UI may not appear in the backend table.
- **Shared-stats route mismatch.** The frontend helper in [`linkedCharactersUtils.ts`](../../packages/frontend/src/logic/utils/linkedCharactersUtils.ts) references a `/gm/shared-stats` path, while the backend's sharing endpoints live under `/api/share` and `/api/linked-characters` ([share.ts](../../packages/backend/src/routes/share.ts)). The actively used path is the backend's; the stale reference should be migrated.

Both are documented here rather than fixed in this docs pass.

## See also

- [Authentication](authentication.md) — auth surfaces and rotation strategy.
- [API reference](../reference/api/index.md) — conventions and per-router pages.
- [Data model](../reference/data-model.md) — Prisma models and ER diagram.
- [Configuration reference](../reference/configuration.md) — every env var.
- [ADR 0002](../adr/0002-monorepo-with-npm-workspaces.md), [ADR 0003](../adr/0003-postgresql-via-prisma-orm.md), [ADR 0008](../adr/0008-vite-as-frontend-build-tool.md) — rationale for the major shape choices.
