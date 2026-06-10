---
title: 0003 — Use PostgreSQL via Prisma ORM
status: accepted
date: 2026-06-10
deciders: [wordsmith-maintainers]
---

# 0003 — Use PostgreSQL via Prisma ORM

## Context

WordSmith's data is mostly relational (users, characters, parties, members, quests, loot) with a few large JSON-typed columns (character `inventory`, party `notes`, GM `data`). Two persistence boundaries were considered: a document store (e.g. MongoDB) or a relational store with first-class JSON columns.

Relational won because:

- Party membership, GM observers, and review requests are joins-heavy.
- Cascade deletes and unique constraints (`(partyId, characterId)`, `(userId, name, rank)`, share tokens) need to be enforced at the store, not the service layer.
- The combat data model has clear foreign keys and benefits from referential integrity.

Within the relational option, PostgreSQL specifically:

- Native `Json` / `Jsonb` columns cover the few free-form fields without leaving the store.
- UUID primary keys are first-class (`@db.Uuid`).
- The ecosystem (Prisma, pg_dump, common managed offerings) is mature.

For the access layer, Prisma was chosen over hand-rolled SQL or a query builder (Kysely, Knex) for:

- Schema-first migrations (`prisma migrate dev` / `deploy`).
- Generated type-safe client; no manual row-type mapping.
- Built-in transaction helper (`prisma.$transaction([…])`).

## Decision

**We will use PostgreSQL 17 as the primary data store and Prisma 7 as the ORM.** The schema lives at [`packages/backend/prisma/schema.prisma`](../../packages/backend/prisma/schema.prisma). Migrations live in `packages/backend/prisma/migrations/` and are immutable once committed. Connection string is the single env var `DATABASE_URL`.

We will not use Prisma's preview-feature surface unless explicitly necessary. We will keep raw-SQL escape hatches to the health-check `SELECT 1`; everything else goes through the Prisma client.

## Consequences

**Positive**

- Strong static guarantees from schema to query call site.
- One canonical migration tool understood by Prisma users.
- Prisma Studio is a useful local-dev introspection tool.

**Negative**

- Coupled to Prisma's release cadence; major upgrades have historically required attention.
- Some non-trivial queries (deeply nested includes) require careful filtering to avoid n+1 surprises.
- JSON column queries are second-class compared to typed columns; we keep JSON intentionally opaque.

**Neutral**

- The Prisma client is generated as part of `npm -w @wordsmith/backend run build` (`prisma generate && tsc -b`). Forgetting to run `prisma generate` produces stale types — wrapping it in the build script keeps that error mode quiet.
