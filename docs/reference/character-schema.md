---
title: Character schema reference
summary: Full JSON shape of a Character document, including the JSON-typed columns whose internal structure lives in the frontend.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Character schema reference

A `Character` is the central player document. The columns are defined in [`packages/backend/prisma/schema.prisma`](../../packages/backend/prisma/schema.prisma); the deeper JSON-typed columns are owned by the frontend type at [`packages/frontend/src/types/Character.ts`](../../packages/frontend/src/types/Character.ts).

## Top-level scalars

| Field              | Type       | Default | Notes                                                                       |
| ------------------ | ---------- | ------- | --------------------------------------------------------------------------- |
| `id`               | `uuid`     |         | Primary key.                                                                |
| `userId`           | `uuid`     |         | Owner. Cascade-deleted with the user.                                       |
| `name`             | `string`   |         | 1–120 chars.                                                                |
| `species`          | `string`   |         | Must be one of the supported character species in [`CHARACTER_SPECIES`](../../packages/shared/src/apiContracts.ts) and match a key in [`speciesStartStats.json`](leveling.md#species-starting-stats). Unknown or retired species are rejected by the API. |
| `level`            | `int`      | `1`     |                                                                             |
| `xp`               | `int`      | `0`     |                                                                             |
| `growth`           | `int`      | `0`     | Unspent growth points.                                                      |
| `growthGain`       | `int`      | `0`     | Growth points pending allocation after a level-up.                          |
| `age`              | `int`      | `0`     |                                                                             |
| `currentHealth`    | `int`      | `0`     | Combat HP.                                                                  |
| `maxHealth`        | `int`      | `0`     |                                                                             |
| `defense`          | `int`      | `0`     | Target number for incoming attacks.                                         |
| `regenerationRate` | `int`      | `0`     | Healing per rest tick / death-save dice.                                    |
| `currentStamina`   | `int`      | `0`     |                                                                             |
| `maxStamina`       | `int`      | `0`     |                                                                             |
| `speed`            | `int`      | `0`     | Movement per action.                                                        |
| `shield`           | `bool`     | `false` | Whether a shield is equipped.                                               |
| `words`            | `string[]` | `[]`    | Word names the character has unlocked.                                      |
| `wordsNum`         | `int`      | `0`     | Total word slots owned (may exceed `words.length`).                         |
| `favAbility`       | `bool`     | `false` | Has chosen a favored ability (a level-5 reward).                            |
| `interjections`    | `int`      | `0`     | Reaction-slot count granted at level 10 and beyond.                         |
| `credits`          | `int`      | `0`     | In-game currency.                                                           |
| `schemaVersion`    | `int`      | `1`     | Bumped when the JSON shape changes; consumed by `characterMigration.ts`.    |
| `channelingStone`  | `string?`  |         | Optional named stone affecting special-ability hit math.                    |
| `portraitFile`     | `string?`  |         | Filename under `PORTRAIT_STORAGE_DIR`; served by `GET /api/portraits/:id`.   |
| `createdAt`        | `datetime` |         |                                                                             |
| `updatedAt`        | `datetime` |         | Used for optimistic-concurrency checks on save.                             |

## JSON columns

The Prisma type is `Json?`. The frontend imposes structure; the backend treats them as opaque.

| Column                   | Frontend shape (`src/types/Character.ts`) | Purpose                                                                |
| ------------------------ | ----------------------------------------- | ---------------------------------------------------------------------- |
| `modifiers`              | `Modifier[]`                              | Temporary stat adjustments (buffs, conditions).                        |
| `notes`                  | `string \| { text, history? }`            | Free-form notes; some clients store history.                           |
| `vitalityChecks`         | `VitalityCheck[]`                         | Per-encounter death-save log.                                          |
| `learnedSkills`          | `LearnedSkill[]` (each has stable `id`)   | **Reviewable.** Acquired skills.                                       |
| `wordPresets`            | `WordPreset[]` (each has stable `id`)     | **Reviewable.** Saved word combinations / spells.                      |
| `proficientWeapons`      | `Weapon[]`                                | Owned weapon definitions with `hit`, `damage`, `cost`.                 |
| `creatures`              | `Companion[]`                             | Owned summons / mounts.                                                |
| `inventory`              | `InventoryItem[]`                         | Carried items; some flag `worn`, `isArmor`, `armorStats`.              |
| `specialCombatAbilities` | `SpecialCombatAbility[]` (each with `id`) | **Reviewable.** Special abilities.                                     |
| `sharingInfo`            | `{ shareToken?, lastSyncAt? }`            | Mirror of `SharedStats` row state.                                     |
| `parties`                | `{ partyId, partyName }[]`                | Denormalised cache for nav UI; authoritative source is `PartyMember`.  |

The three **reviewable** columns drive the `CharacterReviewRequest` rows. Each item in those arrays should carry a stable `id` (uuid or slug) so the review-diff in `syncCharacterReviewRequests` can match items across saves.

## Optimistic concurrency

`PUT /api/characters/:id` accepts an optional `updatedAt` field carrying the last-seen DB timestamp. The server rejects the write with `409 CONFLICT` and `details.serverUpdatedAt` if the DB's `updatedAt` is more than 1 s newer. Clients that omit `updatedAt` get last-write-wins.

## Example payload

```json
{
  "name": "Aria",
  "species": "Elf",
  "level": 5,
  "xp": 15,
  "currentHealth": 18,
  "maxHealth": 18,
  "defense": 50,
  "currentStamina": 12,
  "maxStamina": 12,
  "speed": 12,
  "words": ["Fire", "Force"],
  "wordsNum": 5,
  "schemaVersion": 1,
  "proficientWeapons": [
    { "name": "Longsword", "hit": 20, "damage": "1d10", "cost": 3 }
  ],
  "inventory": [
    {
      "name": "Chain Mail",
      "carrying": true,
      "worn": true,
      "isArmor": true,
      "armorStats": { "defense": 60, "maxExistingDefense": 40, "type": "medium" }
    }
  ],
  "specialCombatAbilities": [
    { "id": "ability-frost-grasp", "name": "Frost Grasp", "cost": 2, "staminaCost": 3 }
  ]
}
```

## See also

- [API — Characters](api/characters.md) — endpoints and review-note side channel.
- [Data model](data-model.md) — Prisma view of the same row.
- [Leveling reference](leveling.md) — what `species` and `level` consume.
- [Character review workflow](../explanation/character-review-workflow.md) — how the three reviewable columns are diffed.
