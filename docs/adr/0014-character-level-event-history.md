---
title: 0014 — Character level-event history with snapshot rollback
status: accepted
date: 2026-06-18
deciders: [wordsmith-maintainers]
---

# 0014 — Character level-event history with snapshot rollback

## Context

Players occasionally need to undo a level-up — pressing the wrong button, miscounting XP, or wanting to revisit a growth-point spend after seeing the downstream consequences. The legacy `processDelevel` flow attempted this by re-deriving the prior state from the leveling rules table. That had three problems:

- It could not faithfully restore growth, words, interjections, and favoured-ability state in every edge case, because `applyLevelUpRewards` mutates many fields and the inverse of "+1 Word" depends on the species, character age, and any GM modifiers in effect at the time of the original level-up.
- Re-derivation broke whenever the rules tables or level-reward strings changed; old characters got rolled back to a state that did not match their actual prior data.
- It was unbounded in granularity ("de-level by N levels") without a record of what those levels actually granted, so the user could not see what they were giving up before confirming.

We also needed a UI surface — a chronological timeline — that exposes the history to the player so they can confirm before rolling back.

Two storage shapes were considered:

1. **JSON column on `Character`** — append entries to a `levelUpHistory` JSONB field. Cheap (no migration); poor for querying, paging, or server-enforced rollback; bloats the character row over time; conflicts with the optimistic-concurrency `updatedAt` because every event also bumps the character.
2. **Dedicated table** — `CharacterLevelEvent` per-character append-only log with a per-event `beforeSnapshot` blob. More moving parts, but rollback becomes a simple "apply snapshot, delete events with `sequence >= target.sequence`" operation in a single transaction.

Within option (2), we considered storing **deltas** (the forward effect of the event) vs **snapshots** (the prior values). Deltas keep events small but require recomputation through the rules engine to invert, which reintroduces the legacy problem. Snapshots are larger (≈1 KB per event) but invertible by simple assignment, and they survive rules-table changes.

## Decision

**We add a `CharacterLevelEvent` table with `beforeSnapshot` blobs and replace `processDelevel` with a snapshot-based rollback endpoint.**

Specifics:

- New model `CharacterLevelEvent { id, characterId, sequence, kind, summary, payload, beforeSnapshot, createdAt }` with `@@unique([characterId, sequence])` and an FK that cascade-deletes with the character.
- `sequence` is assigned server-side inside the create transaction (`max(sequence)+1`), giving a stable per-character ordering without relying on `createdAt` collisions.
- `kind ∈ { XP_LEVEL_UP, GROWTH_SPEND, WORD_SLOT_CHANGE }` (TypeScript union and zod enum at the boundary, plain `String` column to avoid Prisma enum migration churn).
- Three new endpoints under `/api/characters/:id/`: `GET /level-events`, `POST /level-events`, `POST /level-events/:eventId/rollback`. All carry the existing `requireAuth + requireVerified + owner check`. See [api/characters.md](../reference/api/characters.md#level-up-history).
- Rollback semantics: `POST .../rollback` restores fields from `beforeSnapshot` and deletes every event with `sequence ≥ target.sequence` in a single Prisma `$transaction`. The frontend hydrates from the returned character object.
- Only whitelisted character fields apply during rollback (`level`, `xp`, `growth`, `wordsNum`, `words`, `favAbility`, `interjections`, `modifiers`, `maxHealth`, `currentHealth`, `maxStamina`, `currentStamina`, `defense`, `regenerationRate`, `speed`). Snapshot keys outside the whitelist are silently dropped to keep the surface area tight.
- Existing characters get no backfill; the timeline is empty until their next level-up or growth spend.
- `processDelevel` and its UI ("De-level Character" modal in `CharacterSettingsPanel`) are removed. The settings panel now embeds `CharacterHistoryPanel` instead.

## Consequences

**Positive**

- Rollback is deterministic and survives rules-table changes — restoring values from a snapshot does not depend on the current cost/amount lookups.
- The timeline is queryable, paginated, and indexed (`@@index([characterId, createdAt])`), supporting future features like "GM-visible history" without further schema work.
- Optimistic concurrency on the character row stays clean: event writes carry their own `characterUpdatedAt` token but do not themselves bump the character (only rollback does, via the snapshot apply).
- Per-event snapshots double as an audit log — useful for debugging player reports of "this level-up didn't grant what I expected."

**Negative**

- Each event adds ≈1 KB of JSONB. A very long-lived character producing 100 events stores ≈100 KB; acceptable in Postgres but worth revisiting if usage explodes.
- Two parallel write paths exist while the recorder is being wired into new mutation sites — adding a new growth-affecting flow without a recorder call leaves a gap in the history. Mitigated by colocating the field whitelists in [`packages/backend/src/lib/levelEventRollback.ts`](../../packages/backend/src/lib/levelEventRollback.ts) and [`packages/frontend/src/services/levelEvents.ts`](../../packages/frontend/src/services/levelEvents.ts), and by the recorder fanning out from a small number of well-known commit points (`CharactersPage.handleChange` for XP, `IncreaseStatsSection.handleApplyAllChanges` for growth).
- Pre-feature characters lose the legacy de-level option until they generate at least one event. This was explicitly accepted to keep migration scope small.

**Neutral**

- The contracts (`LevelEvent`, `CreateLevelEventRequest`, `RollbackResponse`) live in `@wordsmith/shared` alongside the existing review-workflow shapes, following the convention from [ADR 0010](0010-shared-types-package-for-api-contracts.md).
- The deprecated frontend-only `LevelUpHistoryEntry` type and `Character.levelUpHistory` field are removed; they never persisted through the backend, so there is no data migration.
