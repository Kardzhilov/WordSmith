---
title: 0002 — Use an npm-workspaces monorepo
status: accepted
date: 2026-06-10
deciders: [wordsmith-maintainers]
---

# 0002 — Use an npm-workspaces monorepo

## Context

WordSmith ships three artifacts that must agree at the type level: the React SPA, the Express + Prisma API, and a small shared types package. Splitting these into three repositories would require publishing the shared types as a versioned package (npm or a private registry), CI choreography across three pipelines, and version-skew handling whenever the wire contract changes.

Polyrepo also makes local dev painful: a contributor touching `SessionResponse` would have to publish the shared package, bump it in each consumer, and reinstall before TS would catch the breakage.

## Decision

**We will keep all three packages in a single repository under `packages/*` and use `npm workspaces` to install and link them.** The root `package.json` declares `"workspaces": ["packages/*"]`. Cross-package dependencies use the symbolic version `"*"` and resolve via npm's workspace machinery — no publishing, no version juggling.

Orchestration uses `npm-run-all` for parallel dev (`npm run dev`) and an ordered chain for builds (`shared → backend → frontend`).

We will **not** introduce a heavier monorepo tool (Nx, Turborepo, Lerna) until the workspace count or build-graph complexity justifies it.

## Consequences

**Positive**

- Cross-package refactors are atomic — one PR touches frontend, backend, and shared types.
- `tsc` sees the entire graph; type errors at the wire boundary surface immediately.
- One ESLint, one TypeScript, one CI pipeline.
- New contributors run a single `npm install` to be productive.

**Negative**

- A single failing build blocks the whole repo's CI.
- The combined `node_modules` is larger than any single package would be in isolation.
- Workspace globs in tooling occasionally surprise (e.g. `npm -w <pkg> run <script>` is the canonical incantation).

**Neutral**

- The `scripts/combat-sim/` directory lives outside `packages/*` because it is a self-contained CLI without a published artifact. It still imports from frontend data files relatively.
