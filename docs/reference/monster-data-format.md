---
title: Monster data format reference
summary: JSON shape for static bestiary entries and custom monsters, with the canonical example.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Monster data format reference

Static monsters live under [`packages/frontend/src/data/monsters/<RANK>/<slug>.json`](../../packages/frontend/src/data/monsters/) and are compiled into the bestiary by `generateBestiary.cjs`. Custom monsters use the **same shape** and are persisted via `/api/monsters/custom` ([api/monsters.md](api/monsters.md)).

The folder [`packages/frontend/src/data/monsters/README.md`](../../packages/frontend/src/data/monsters/README.md) is the authoritative quick-reference; this page is its complete schema sibling.

## Folder layout

```text
packages/frontend/src/data/monsters/
├── F/    # Rank F (weakest)
│   ├── chicken.json
│   └── ...
├── E/
├── D/
├── C/
├── B/
├── A/
└── S/    # Rank S (strongest)
```

One file per monster. Filename should be the kebab-case `name`. The folder must match `rank`.

## Schema

| Field              | Type                                | Required | Notes                                                                |
| ------------------ | ----------------------------------- | -------- | -------------------------------------------------------------------- |
| `name`             | string                              | yes      | Display name. Unique per rank.                                       |
| `description`      | string                              | yes      | One paragraph for the bestiary page.                                 |
| `health`           | int ≥ 1                             | yes      | Max HP.                                                              |
| `defense`          | int ≥ 0                             | yes      | Target number for incoming attack rolls.                             |
| `actions`          | int ≥ 1                             | yes      | Actions per turn.                                                    |
| `speed`            | int ≥ 0                             | yes      | Movement per action.                                                 |
| `movement_types`   | string[]                            | yes      | Subset of `Land`, `Fly`, `Swim`, `Burrow`, `Climb`.                  |
| `attacks`          | `Attack[]` (see below)              | yes      | At least one attack expected.                                        |
| `restCheck`        | int ≥ 0                             | yes      | Death-save target rolled when downed.                                |
| `specialAbilities` | string[]                            | no       | Each entry is `"Name: Description"`. Counts toward threat.           |
| `immunities`       | string[]                            | yes      | Damage types this monster fully resists.                             |
| `weaknesses`       | string[]                            | no       | Damage types that deal extra damage.                                 |
| `resistances`      | string[]                            | no       | Damage types reduced (but not nullified).                            |
| `relations`        | string[]                            | no       | Free-form behavioural / lore notes.                                  |
| `size`             | `"Tiny" \| "Small" \| "Average" \| "Large" \| "Huge" \| "Colossal"` | yes | Drives threat size modifier. |
| `type`             | string[]                            | yes      | Taxonomy tags (e.g. `["Beast", "Mammal"]`).                          |
| `rank`             | `"F" \| "E" \| "D" \| "C" \| "B" \| "A" \| "S"` | yes | Must match folder.                                       |
| `attitude`         | string                              | yes      | `"Hostile"`, `"Neutral"`, `"Friendly"`, etc.                         |

> [!WARNING]
> Do **not** include a `threatLevel` field in JSON files. The bestiary generator computes it from [`threatConfig.json`](threat-config.md). Hand-set values are ignored and will go stale.

### Attack shape

```json
{
  "name": "Bite",
  "toHit": "+3",
  "damage": "1d6+1",
  "range": "Melee",
  "target": "Single",
  "exertion": 1
}
```

| Field      | Type   | Notes                                                                       |
| ---------- | ------ | --------------------------------------------------------------------------- |
| `name`     | string | Display name.                                                               |
| `toHit`    | string | Signed modifier or absolute (e.g. `"+3"`, `"-1"`).                          |
| `damage`   | string | Dice expression (`"1d6+1"`, `"2d8"`).                                       |
| `range`    | string | `"Melee"`, `"Short"`, `"Medium"`, `"Long"`, or a numeric distance string.   |
| `target`   | string | `"Single"`, `"Cone"`, `"AoE"`, `"Line"`, etc.                               |
| `exertion` | int    | Stamina cost per use. Drives the offensive contribution to threat.          |

## Canonical example

```json
{
  "name": "Goblin",
  "description": "A small green humanoid that fights in packs.",
  "health": 15,
  "defense": 4,
  "actions": 3,
  "speed": 6,
  "movement_types": ["Land"],
  "attacks": [
    { "name": "Rusty Dagger", "toHit": "+3", "damage": "1d4+2", "range": "Melee", "target": "Single", "exertion": 1 }
  ],
  "restCheck": 10,
  "immunities": [],
  "size": "Small",
  "type": ["Humanoid"],
  "rank": "E",
  "attitude": "Hostile"
}
```

## Editing workflow

1. Add or edit a file in the correct rank folder.
2. Run `npm -w @wordsmith/frontend run generate-bestiary` (or `make beasts`).
3. Inspect the generated markdown under `packages/frontend/public/docs/bestiary/`.
4. Commit both the JSON and the regenerated bestiary.

See [how-to/add-or-update-a-monster.md](../how-to/add-or-update-a-monster.md) for a worked example.

## See also

- [Threat configuration](threat-config.md).
- [Bestiary generation explanation](../explanation/bestiary-generation.md).
- [API — Monsters](api/monsters.md) — custom-monster CRUD uses the same shape.
