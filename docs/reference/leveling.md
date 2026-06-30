---
title: Leveling and species reference
summary: XP thresholds, level rewards, and per-species starting stats consumed by the character system.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Leveling and species reference

The character system reads two static JSON files at build time. This page documents their shape so they can be edited safely.

## XP thresholds and level rewards

Source: [`packages/frontend/src/data/leveling.json`](../../packages/frontend/src/data/leveling.json).

```json
{
  "levels": [
    { "levelRange": "1",     "xp": 0, "rewards": ["Racial Stats", "3 Words"] },
    { "levelRange": "2-4",   "xp": 3, "rewards": ["+ Growth Points", "+2 Words"] },
    { "levelRange": "5",     "xp": 3, "rewards": ["+ Growth Points", "+2 Words", "Favored Ability"] }
  ]
}
```

| Field        | Type     | Meaning                                                                                          |
| ------------ | -------- | ------------------------------------------------------------------------------------------------ |
| `levelRange` | string   | Either a single level (`"5"`), a closed range (`"2-4"`), or an open range (`"21+"`).             |
| `xp`         | int      | XP required to advance **into the first level of this range** from the previous level.           |
| `rewards`    | string[] | Human-readable bullet list of what the player gains at each level in this range.                 |

The frontend formats rewards in level-up dialogs; the simulator uses `xp` thresholds to estimate progression. There is no machine-readable schema for `rewards` — entries marked with `"+1 Word"` and similar are parsed by the level-up UI via string matching.

## Species starting stats

Source: [`packages/frontend/src/data/speciesStartStats.json`](../../packages/frontend/src/data/speciesStartStats.json). Top-level keys are species names (e.g. `Human`, `Arcan`, `Beastkin`, `Changeling`, …).

```json
{
  "Human": {
    "baseStats": {
      "health": 13, "stamina": 5, "regeneration": 1, "speed": 10, "defense": 40
    },
    "levelStats": {
      "growthGain": { "amount": 7 },
      "health":     { "cost": 1, "amount": 1 },
      "stamina":    { "cost": 1, "amount": 1 },
      "regeneration": { "cost": 3, "amount": 1 },
      "speed":      { "cost": 5, "amount": 2 },
      "defense":    { "cost": 2, "amount": 2 }
    },
    "inheritedSkills": [
      { "name": "Stubborn Adaptability", "description": "…" }
    ]
  }
}
```

### Per-species fields

| Field             | Type     | Meaning                                                                                             |
| ----------------- | -------- | --------------------------------------------------------------------------------------------------- |
| `baseStats`       | object   | Stats granted at level 1 when the species is chosen.                                                 |
| `baseStats.health` | int     | Starting `maxHealth` and `currentHealth`.                                                            |
| `baseStats.stamina`| int     | Starting `maxStamina` and `currentStamina`.                                                          |
| `baseStats.regeneration` | int | Starting `regenerationRate`.                                                                       |
| `baseStats.speed` | int      | Starting `speed`.                                                                                    |
| `baseStats.defense`| int     | Starting `defense`.                                                                                  |
| `levelStats`      | object   | Costs and amounts available when spending growth points on stats during level-up.                    |
| `levelStats.growthGain.amount` | int | Growth points granted per level-up.                                                          |
| `levelStats.<stat>.cost` | int | Growth-point cost to buy one increment of this stat.                                                |
| `levelStats.<stat>.amount` | int | Stat increment granted per purchase.                                                            |
| `inheritedSkills` | array    | Species-innate skill descriptions surfaced in the character sheet.                                   |

### Adding a species

1. Add a new top-level key to the JSON with all five `baseStats` and the same `levelStats` keys.
2. Add at least one `inheritedSkills` entry (or an empty array).
3. Restart the frontend dev server — the JSON is imported eagerly at module load.

> [!NOTE]
> Removing or renaming an existing species will break characters that reference it. Confirm no saved characters use the species, or migrate first via [`characterMigration.ts`](../../packages/frontend/src/logic/characterMigration.ts). Also update `CHARACTER_SPECIES` in [`packages/shared/src/apiContracts.ts`](../../packages/shared/src/apiContracts.ts), because the backend rejects unknown or retired species on character create/update.

## See also

- [Character schema](character-schema.md) — the character document that consumes these.
- [Character system explanation](../explanation/character-system.md) — leveling cycle and `processXpGain()`.
