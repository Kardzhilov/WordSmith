---
title: 0013 — Character review request workflow
status: accepted
date: 2026-06-10
deciders: [wordsmith-maintainers]
---

# 0013 — Character review request workflow

## Context

WordSmith characters carry items that affect combat balance: special abilities, learned skills, and word presets. Letting players freely add or edit these without GM visibility produced two bad outcomes:

- Players bringing items the GM didn't expect into combat, with no chance to negotiate first.
- GMs only learning about new items when they triggered mid-encounter.

Two designs were considered:

1. **Permissioned writes** — the GM has to approve a player save before it applies. Awful UX; turns every level-up into a synchronous handshake.
2. **Asynchronous review queue** — the player saves freely; an audit record per reviewable item gets created and the GM acts on it later.

Option (2) preserves the offline-friendly write path while making "the GM hasn't seen this yet" a first-class state.

## Decision

**We will track per-item reviews via a `CharacterReviewRequest` table** with the lifecycle `PENDING → APPROVED | CHANGES_REQUESTED`. Editing an underlying item resets the row to `PENDING`.

Specifics:

- Three character fields are reviewable: `specialCombatAbilities`, `wordPresets`, `learnedSkills`. Each entry must carry a stable `id` used as `itemKey`.
- Uniqueness on `(characterId, itemType, itemKey)` ensures one row per item, mutating through its lifecycle.
- The save-time diff happens in the same DB transaction as the character update via [`syncCharacterReviewRequests`](../../packages/backend/src/lib/characterReviewDiff.js). New items get `PENDING` rows; mutated items reset to `PENDING`; removed items leave their rows alone.
- The player may attach a `playerNote` per item on save via the `reviewNotes` side-channel on `PUT /api/characters/:id`.
- The GM endpoints (`POST .../approve`, `POST .../request-changes`) require sharing a party with the target character. `request-changes` requires a `gmNote`.

The workflow is documented in detail at [character review workflow](../explanation/character-review-workflow.md).

## Consequences

**Positive**

- Players can save and play offline; reviews catch up when both parties are online.
- Every reviewable change has an audit trail with snapshots of the submitted state.
- The GM dashboard surfaces a per-character pending count for quick triage.

**Negative**

- The diff function adds complexity to every character save.
- Items without a stable `id` are invisible to the workflow — the player-side UI must remember to generate ids.

**Neutral**

- `APPROVED` and `CHANGES_REQUESTED` are terminal *for that revision* — editing the item resets the state. This is the expected behaviour (the GM is approving a specific shape, not the slot).
- A "lazy backfill" exists on the GM read endpoint: legacy items without a review row get a `PENDING` row created on first GM view, so pre-feature characters can be approved without forcing a re-save.
