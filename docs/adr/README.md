---
title: ADR Index
summary: Chronological log of WordSmith architecture decisions with status and one-line summary.
mode: reference
status: stable
last_updated: 2026-06-19
owners: [wordsmith-maintainers]
---

# ADR Index

Append-only log of architecturally significant decisions. Numbers are never reused. See [0001 — Record architecture decisions](0001-record-architecture-decisions.md) for the meta-rule.

| #    | Title                                                                                          | Date       | Status   |
| ---- | ---------------------------------------------------------------------------------------------- | ---------- | -------- |
| 0001 | [Record architecture decisions](0001-record-architecture-decisions.md)                         | 2026-06-10 | accepted |
| 0002 | [Monorepo with npm workspaces](0002-monorepo-with-npm-workspaces.md)                           | 2026-06-10 | accepted |
| 0003 | [PostgreSQL via Prisma ORM](0003-postgresql-via-prisma-orm.md)                                 | 2026-06-10 | accepted |
| 0004 | [Native email/password auth over OAuth](0004-native-email-password-auth-over-oauth.md)         | 2026-06-10 | accepted |
| 0005 | [JWT access with rotating refresh cookies](0005-jwt-access-with-rotating-refresh-cookies.md)   | 2026-06-10 | accepted |
| 0006 | [Server-side state via REST API](0006-server-side-state-via-rest-api.md)                       | 2026-06-10 | accepted |
| 0007 | [MUI v7 as component library](0007-mui-v7-as-component-library.md)                             | 2026-06-10 | accepted |
| 0008 | [Vite as frontend build tool](0008-vite-as-frontend-build-tool.md)                             | 2026-06-10 | accepted |
| 0009 | [Playwright for e2e, Vitest for backend](0009-playwright-for-e2e-vitest-for-backend.md)        | 2026-06-10 | accepted |
| 0010 | [Shared types package for API contracts](0010-shared-types-package-for-api-contracts.md)       | 2026-06-10 | accepted |
| 0011 | [Static monster data with build-time bestiary](0011-static-monster-data-with-build-time-bestiary.md) | 2026-06-10 | accepted |
| 0012 | [Config-driven threat calculation](0012-config-driven-threat-calculation.md)                   | 2026-06-10 | accepted |
| 0013 | [Character review request workflow](0013-character-review-request-workflow.md)                 | 2026-06-10 | accepted |
| 0014 | [Character level-event history with snapshot rollback](0014-character-level-event-history.md)  | 2026-06-18 | accepted |
| 0015 | [GM-owned multi-party encounters with N-team free-for-all](0015-gm-owned-multi-party-encounters.md) | 2026-06-19 | accepted |

## Filing a new ADR

1. Pick the next free number (look at the highest existing filename).
2. Copy [0001-record-architecture-decisions.md](0001-record-architecture-decisions.md) as a template.
3. Fill in `title`, `status: proposed`, `date`, `deciders`.
4. Add a row to the table above.
5. When merged, update `status` to `accepted`.

Never edit an existing ADR's body after it is `accepted`. To reverse a decision, write a new ADR that supersedes it and update the old one's `status` field only.
