---
title: Threat configuration reference
summary: Every weight and modifier consumed by the threat-level formula, with the field definitions and their effect.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Threat configuration reference

The threat level of a monster is computed from a single JSON file: [`packages/frontend/src/data/threatConfig.json`](../../packages/frontend/src/data/threatConfig.json). It is consumed by both the TypeScript implementation ([`threatCalculation.ts`](../../packages/frontend/src/logic/utils/threatCalculation.ts)) used in the SPA and the CommonJS twin used by the bestiary generator. Edit one file, both implementations update.

This page enumerates every field. For the formula itself, see [explanation/threat-calculation.md](../explanation/threat-calculation.md).

## Stat weights

Each field is a multiplier applied to one of the monster's combat scalars.

| Field            | Type   | Effect                                                                                    |
| ---------------- | ------ | ----------------------------------------------------------------------------------------- |
| `healthWeight`   | number | Multiplied by `monster.health`.                                                            |
| `defenseWeight`  | number | Multiplied by `monster.defense`.                                                           |
| `actionsWeight`  | number | Multiplied by `monster.actions`.                                                           |
| `speedWeight`    | number | First multiplier on `monster.speed`. Applied with `speedMultiplier`.                       |
| `speedMultiplier`| number | Second multiplier on `monster.speed`, so the speed term is `speed × speedWeight × speedMultiplier`. |

Increasing any of these makes the same monster compute as more dangerous.

## Offensive weights

| Field                       | Type   | Effect                                                                                                          |
| --------------------------- | ------ | --------------------------------------------------------------------------------------------------------------- |
| `attacksWeight`             | number | Final multiplier on the sum of per-attack exertion contributions.                                                |
| `attackExertionMultiplier`  | number | Per-attack multiplier on `attack.exertion`. Total attack contribution = Σ(exertion × multiplier) × `attacksWeight`. |
| `specialAbilitiesWeight`    | number | Final multiplier on the special-ability contribution.                                                            |
| `specialAbilitiesMultiplier`| number | Per-ability multiplier on the **count** of special abilities. Contribution = count × multiplier × `specialAbilitiesWeight`. |

## Damage-type weights

Per-entry weight added once per immunity / weakness / resistance the monster declares.

| Field                | Type   | Notes                                                  |
| -------------------- | ------ | ------------------------------------------------------ |
| `immunitiesWeight`   | number | Positive — immunities increase threat.                  |
| `weaknessesWeight`   | number | **Negative** in the default config (weaknesses reduce). |
| `resistancesWeight`  | number | Positive — resistances increase threat.                 |

## Size modifiers

Multiplicative factor applied **after** all per-stat contributions are summed. Unknown sizes fall back to `1.0`.

| Size       | Default modifier |
| ---------- | ---------------- |
| `Tiny`     | 0.5              |
| `Small`    | 0.8              |
| `Average`  | 1.0              |
| `Large`    | 1.3              |
| `Huge`     | 1.6              |
| `Colossal` | 2.0              |

## Rank modifiers

Multiplicative factor applied after size. Unknown ranks fall back to `1.0`.

| Rank | Default modifier |
| ---- | ---------------- |
| `F`  | 0.5              |
| `E`  | 1.0              |
| `D`  | 1.5              |
| `C`  | 2.0              |
| `B`  | 3.0              |
| `A`  | 4.0              |
| `S`  | 5.0              |

## Current defaults

For reference, the live file as of `last_updated`:

```json
{
  "healthWeight": 0.3,
  "defenseWeight": 0.2,
  "actionsWeight": 3,
  "speedWeight": 0.4,
  "speedMultiplier": 0.1,
  "attacksWeight": 1,
  "attackExertionMultiplier": 2,
  "specialAbilitiesWeight": 4,
  "specialAbilitiesMultiplier": 2,
  "immunitiesWeight": 10,
  "weaknessesWeight": -5,
  "resistancesWeight": 8,
  "sizeModifiers": { "Tiny": 0.5, "Small": 0.8, "Average": 1.0, "Large": 1.3, "Huge": 1.6, "Colossal": 2.0 },
  "rankModifiers":  { "F": 0.5, "E": 1.0, "D": 1.5, "C": 2.0, "B": 3.0, "A": 4.0, "S": 5.0 }
}
```

## Editing

1. Change values in [`packages/frontend/src/data/threatConfig.json`](../../packages/frontend/src/data/threatConfig.json).
2. Run `npm -w @wordsmith/frontend run generate-bestiary` (or `make beasts`) to refresh the static markdown bestiary.
3. Calibrate against playtests using [`scripts/combat-sim`](../../scripts/combat-sim/README.md).

## See also

- [Threat calculation explanation](../explanation/threat-calculation.md) — the formula end-to-end.
- [Monster data format](monster-data-format.md) — fields the formula reads.
- [Combat simulator explanation](../explanation/combat-simulator.md).
