---
title: Character system
summary: How characters progress through XP and levels, where species rules apply, and how migrations keep old character documents valid.
mode: explanation
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Character system

A character document is the single richest object in WordSmith. This page explains the lifecycle: how characters start, how they level up, and how the on-disk schema is migrated when fields change shape.

For the JSON layout itself see [character schema](../reference/character-schema.md). For the wire shape see [shared types](../reference/shared-types.md).

## Starting a character

Character creation picks a **species** (e.g. `Human`, `Arcan`, `Beastkin`, `Changeling`, …). The species key looks up a record in [`speciesStartStats.json`](../reference/leveling.md#species-starting-stats):

- `baseStats` — starting `health`, `stamina`, `regeneration`, `speed`, `defense`.
- `levelStats` — cost/amount table the level-up UI uses when spending growth points on stats.
- `inheritedSkills` — species-innate skill text shown on the sheet.

The character is created at `level: 1, xp: 0` with the species' base stats and three Words.

## XP and leveling

The XP-to-level table is in [`leveling.json`](../reference/leveling.md#xp-thresholds-and-level-rewards). Ranges map a level (or band) to the XP needed to advance and a human-readable reward list:

| Level | XP cost | Notable rewards                                  |
| ----- | ------- | ------------------------------------------------ |
| 1     | 0       | Racial Stats, 3 Words                            |
| 2–4   | 3       | + Growth Points, +2 Words                        |
| 5     | 3       | + Growth Points, +2 Words, **Favored Ability**   |
| 6–9   | 5       | + Growth Points, +2 Words                        |
| 10    | 5       | + Growth Points, +2 Words, **Interjection**      |
| 11–19 | 5       | + Growth Points, +2 Words                        |
| 20    | 5       | + Growth Points, +2 Words, +1 Interjection       |
| 21+   | 5       | ½ Growth Points (even levels), +1 Word (odd)     |

XP is awarded by the GM and applied by the player. The function `processXpGain(character, amountGained)` (in the character service) adds XP, advances `level` while there is enough XP for the next threshold, and pushes any granted `growthGain` onto the character so the next save shows a "spend growth points" prompt.

When the player spends growth points the UI calls `applyLevelUpRewards(character, picks)`, which deducts from `growth` and adds to the chosen stats using the species' `cost`/`amount` table. The resulting writes to the backend go through `PUT /api/characters/:id` and are subject to the same optimistic-concurrency rules ([api/characters.md](../reference/api/characters.md)).

## Level-up history and rollback

Every XP-driven level-up and every growth-point spend is recorded as an immutable `CharacterLevelEvent` row keyed by the character. The player can open **Character Settings → Level-up History** to see a chronological timeline and roll the character back to any prior entry. Rollback is server-side and atomic:

1. The event's `beforeSnapshot` (a JSONB blob of the character fields the event mutated) is applied to the character row.
2. Every event with `sequence >= target.sequence` is deleted.
3. The updated character is returned to the frontend, which re-hydrates the active character state.

Snapshots are field-targeted (level, xp, growth, word slots, etc. — see [api/characters.md](../reference/api/characters.md)), so rollback stays deterministic even if the rules evolve. Pre-existing characters created before this feature have no events; the timeline is empty until they trigger the next level-up or growth spend. The legacy "De-level Character" affordance has been removed in favour of snapshot rollback. See [ADR 0014 — character level events](../adr/0014-character-level-event-history.md).

> [!NOTE]
> Tests for `processXpGain` and `applyLevelUpRewards` are explicitly called out as missing in the project todo. Until they land, treat any change to these functions as risky.

## Words, skills, abilities — what gets reviewed

Three character collections drive the GM review workflow:

- `learnedSkills`
- `wordPresets`
- `specialCombatAbilities`

Each entry in these arrays should carry a stable `id` field. When the character is saved, [`syncCharacterReviewRequests`](../../packages/backend/src/lib/characterReviewDiff.js) diffs the previous and current values: new entries create `CharacterReviewRequest` rows in `PENDING`, mutated entries reset existing rows to `PENDING`, and removed entries leave their rows untouched as history. See [character review workflow](character-review-workflow.md).

Free-form fields (`notes`, `inventory`, `modifiers`) do not trigger reviews — they are the player's space.

## The Favored Ability and Interjections

At level 5 the player picks a **Favored Ability** — a special-ability slot whose hit modifier formula gets a permanent bump. The `favAbility` boolean records whether the pick has been made; the actual ability lives in `specialCombatAbilities` and is identified per-character.

Starting at level 10 the character gets **Interjections** — reaction slots that can interrupt another combatant's turn. `interjections` is an integer count; the Initiative Tracker UI consumes it when the GM offers reaction opportunities.

## Character migration

When the character JSON shape changes (a new field, a renamed property, a moved key), the schema gets a bump:

```ts
character.schemaVersion = 2;
```

[`characterMigration.ts`](../../packages/frontend/src/logic/characterMigration.ts) holds a versioned migration table. The character context calls `migrateCharacter(loaded)` on every fetch; missing or older `schemaVersion` values are walked forward through each migration step. The result is re-saved on the next user write — there is no separate background sweep.

Migrations are **in-place and lossy-friendly**: they prefer to default new fields to safe values and drop obsolete ones. They never reach into other tables. Party-side migrations are handled separately by [`partyMigration.ts`](../../packages/frontend/src/logic/partyMigration.ts).

## Portraits and sharing

A character may have a `portraitFile` (see [api/portraits.md](../reference/api/portraits.md)) and may opt-in to sharing via `sharingInfo`. Enabling sharing creates a `SharedStats` row addressed by an opaque token — see [sharing and linked characters](sharing-and-linked-characters.md).

## See also

- [Character schema reference](../reference/character-schema.md).
- [Leveling reference](../reference/leveling.md).
- [Character review workflow](character-review-workflow.md).
- [API — Characters](../reference/api/characters.md).
- [Combat system](combat-system.md) — uses the resulting stats every turn.
