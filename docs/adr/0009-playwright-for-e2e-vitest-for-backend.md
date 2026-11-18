---
title: 0009 — Playwright for e2e, Vitest + Supertest for backend
status: accepted
date: 2026-06-10
deciders: [wordsmith-maintainers]
---

# 0009 — Playwright for e2e, Vitest + Supertest for backend

## Context

WordSmith has two distinct test pyramids:

- **Backend** — Express routes against a real PostgreSQL database, including auth flows, rate limits, and transactions. Wants fast iteration and full HTTP-stack assertions.
- **Frontend** — A user-journey-level guarantee that the SPA + backend integrate (login, character creation, party join, combat session persistence). Wants real-browser rendering.

Constraints:

- Backend tests must use a *real* Postgres so Prisma transactions and constraints behave realistically. Mocking is a liability for an ORM-heavy app.
- Frontend tests must work against the actual built UI; JSDOM is too lossy for MUI interactions.

## Decision

**Backend: Vitest + Supertest.**

- Test runner: Vitest 5 (single `vitest run` for CI; `vitest --watch` for dev).
- HTTP harness: Supertest against the Express app instance from `createApp()`.
- Each test file is independent; setup in [`tests/setup.ts`](../../packages/backend/tests/setup.ts) connects to a database whose name **must** contain `test` (refuses to run otherwise — protects the dev DB).
- Email sending is mocked at the `emailService` boundary so tests assert on token issuance, not deliverability.

**Frontend: Playwright.**

- One config in [`packages/frontend/playwright.config.ts`](../../packages/frontend/playwright.config.ts) starts both the frontend dev server and the backend dev server before tests run.
- Tests live in [`packages/frontend/tests/e2e/`](../../packages/frontend/tests/e2e/) and use shared helpers for register / login / cleanup.
- Real Chromium is the primary target; Firefox / WebKit add-ons are not run in CI by default.

We do **not** add a third level of unit tests for the frontend in this pass. The `src/logic/` directory is framework-free and would be testable with Vitest; this is a known gap recorded in the project todo.

## Consequences

**Positive**

- Backend tests catch SQL constraint violations, Prisma transaction failures, and middleware ordering issues the way the production code path would.
- Frontend tests boot both servers, so a misconfigured `vite.config.ts` proxy fails CI rather than at deploy time.
- Vitest and Playwright are independent — failures in one do not block the other locally.

**Negative**

- Playwright tests are slow (real browsers, real network). CI runtime is dominated by them.
- Backend tests need a real Postgres on the CI host or container; adds setup complexity.
- No frontend unit-test layer yet; combat AI heuristics and threat math live in the simulator, not unit tests.

**Neutral**

- The Playwright suite is the primary regression net for UI / auth integration. The combat simulator covers game-rules math but is run on demand, not in CI.
