---
title: 0010 — A shared types package for API contracts
status: accepted
date: 2026-06-10
deciders: [wordsmith-maintainers]
---

# 0010 — A shared types package for API contracts

## Context

The frontend and backend exchange JSON over HTTP. Without a shared definition of those shapes, two failure modes are common:

- The backend changes a field; the frontend keeps a stale type and looks fine in `tsc` until runtime.
- The frontend assumes a field exists that the backend never returned; defensive `?.` accumulates everywhere.

Three options:

1. **Hand-mirrored interfaces** in both packages. The classic source of drift.
2. **Generated code from an OpenAPI spec.** Powerful but adds a generation step, an external schema file, and a code-gen template to maintain.
3. **A shared TypeScript package** importing types into both consumers directly.

WordSmith's API surface is small enough that hand-written types are practical and clearer than generated ones. The monorepo ([ADR 0002](0002-monorepo-with-npm-workspaces.md)) makes a shared package effectively free — no publishing, just a workspace link.

## Decision

**We will keep wire-level types in `packages/shared` and import them via `@wordsmith/shared` in both the backend and the frontend.** The package has exactly one source file ([`apiContracts.ts`](../../packages/shared/src/apiContracts.ts)) and a barrel ([`index.ts`](../../packages/shared/src/index.ts)).

Hard rules:

- **No runtime imports.** No `node:*`, no DOM globals, no `fetch`. The package must tree-shake into the browser bundle cleanly.
- **Only types that cross the wire.** Internal-only types stay where they're used. Domain shapes (the full `Character` JSON) live in the frontend `src/types/` because the backend treats those columns as opaque.
- **Stable contract.** Renaming or removing an exported type is a breaking change for both consumers; ship the new name alongside the old, deprecate, then remove in a later release.

We will revisit OpenAPI generation if either the API surface or the consumer count grows enough to make hand-written types painful.

## Consequences

**Positive**

- One source of truth for `AuthUser`, `SessionResponse`, `CharacterReviewRequest`, the error envelope, and review enums.
- Renaming or restructuring a wire field is a single PR that fails to compile on every misuse.
- Zero publishing overhead.

**Negative**

- The package has high churn potential — discipline is required to keep it strictly to wire-level shapes.
- Type-only packages can be invisible to less experienced contributors who don't recognise the import.

**Neutral**

- Domain shapes (the rich `Character` JSON, party rank logic) intentionally live in the frontend; the backend treats those columns as `Json`. See [character schema](../reference/character-schema.md).
