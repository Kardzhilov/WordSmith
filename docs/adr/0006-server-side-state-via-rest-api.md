---
title: 0006 — Server-side state via REST API
status: accepted
date: 2026-06-10
deciders: [wordsmith-maintainers]
---

# 0006 — Server-side state via REST API

## Context

Pre-2026, WordSmith was an offline-first SPA backed by browser `localStorage` and `IndexedDB`. That worked for one player on one device but blocked the natural use cases: a player switches phone → laptop, a GM observes a player's stats, multiple players in one party.

The options:

1. **Sync the existing IndexedDB up to a backend** — keep the client-side schema, add a sync engine.
2. **Move authoritative state to a REST API** with Postgres — treat the browser as a thin client.
3. **CRDT-based real-time sync** (Yjs, Automerge) — fancy, way more than the use case needs.

We picked (2). Option (1) requires reconciling concurrent edits across stale clients without a strong consistency anchor, which is the hardest part of any sync system. Option (3) is overkill for hobby-scale, low-frequency edits.

## Decision

**Server-side state via a REST API at `/api/*` is the source of truth.** The frontend reads on mount and writes on user actions. The Express + Prisma backend ([ADR 0003](0003-postgresql-via-prisma-orm.md)) owns every authoritative record.

Architecture notes:

- Endpoints are conventional REST with JSON bodies. See [API reference](../reference/api/index.md).
- Optimistic-concurrency is implemented per-collection where it matters most: character saves carry `updatedAt` and a stale write returns `409 CONFLICT`. Combat sessions and party metadata use last-write-wins.
- An offline queue (`idb`, `getSyncQueueCount`) on the frontend retries mutations when connectivity returns, but the **server** still resolves conflicts.
- Character documents carry a `schemaVersion`. Frontend migrations rewrite stale shapes in place; backend never migrates JSON columns.

We considered tRPC for the wire layer and rejected it: the type sharing via `@wordsmith/shared` ([ADR 0010](0010-shared-types-package-for-api-contracts.md)) gives us enough type safety without the additional tooling.

## Consequences

**Positive**

- A character is reachable from any device the user logs into.
- GM observers can read character data they have no local copy of.
- Backups, exports, and analytics all read from one source.

**Negative**

- The app needs the backend to be reachable for first load; PWA caching only helps after the initial sync.
- Every write is a network round-trip; the SPA has to handle latency gracefully (saving states, error toasts).
- IndexedDB is now an offline cache, not the source of truth.

**Neutral**

- A subset of GM data (notes, some campaign content) is still browser-local — flagged as a known inconsistency in [architecture](../explanation/architecture.md#known-inconsistencies) and on the migration list.
