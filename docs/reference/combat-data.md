---
title: Combat data reference
summary: Static combat datasets under packages/frontend/src/data/combat that drive action economy, equipment, and special abilities.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Combat data reference

The frontend ships a small set of JSON datasets that encode combat-rules constants. They are imported eagerly by both UI components and the combat simulator. This page lists each file and the contract it exposes.

Folder: [`packages/frontend/src/data/combat/`](../../packages/frontend/src/data/combat/).

## `actionCount.json`

Maps current stamina to the number of actions a combatant gets that turn. Consumed by [`actionCount.ts`](../../packages/frontend/src/logic/combat/actionCount.ts) and the simulator.

```json
{
  "Actions": {
    "Stamina": {
      "0": "0",
      "1": "1-3",
      "2": "4-6",
      "3": "7-9",
      "4": "10+"
    }
  }
}
```

The values are stamina ranges (`"min-max"`) or open-ended (`"min+"`). The function returns the first matching action count for the queried stamina, or `0` if none matches.

## `standardActions.json`

Catalogue of free / standard actions every combatant can take (attack, defend, dash, rest, etc.). Each entry has at minimum a `name`, `description`, and `staminaCost`. Consumed by the action picker UI.

## `rulesActions.json`, `rulesActionCount.json`

Authoring sources for the rules-page renderings of the same content. The `generate-rules` build step compiles them into markdown under `public/docs/rules/`.

## `basicArmor.json`

Catalogue of default armours.

| Field         | Type    | Meaning                                                  |
| ------------- | ------- | -------------------------------------------------------- |
| `name`        | string  | Display name.                                            |
| `defense`     | int     | Defense added when worn.                                 |
| `maxExistingDefense` | int  | Soft cap on base defense before this armour kicks in.    |
| `type`        | string  | `"light"`, `"medium"`, or `"heavy"`.                    |

## `basicShields.json`

| Field      | Type   | Meaning                                            |
| ---------- | ------ | -------------------------------------------------- |
| `name`     | string | Display name.                                      |
| `defense`  | int    | Defense added when equipped.                       |
| `bonusOnDefend` | int | Extra defense while the `Defend` action is active. |

## `basicWeapons.json`

| Field      | Type   | Meaning                                                          |
| ---------- | ------ | ---------------------------------------------------------------- |
| `name`     | string | Display name.                                                    |
| `hit`      | int    | `toHit` modifier.                                                |
| `damage`   | string | Dice expression (`"1d6+1"`).                                     |
| `cost`     | int    | Stamina cost per attack.                                         |
| `range`    | string | `"Melee"` or numeric range.                                      |
| `type`     | string | Optional damage type (`"Slashing"`, `"Piercing"`, `"Fire"`…).    |

## `specialAbility/`

Sub-folder of pre-authored special combat abilities, each as its own JSON document. The character sheet imports the index and offers them as drop-in `specialCombatAbilities` entries.

| Field         | Type     | Meaning                                                                 |
| ------------- | -------- | ----------------------------------------------------------------------- |
| `id`          | string   | Stable identifier (also used as the review-request `itemKey`).          |
| `name`        | string   | Display name.                                                           |
| `description` | string   | Rules text.                                                             |
| `cost`        | int      | Level cost when used in the special-ability hit-mod formula `(level − cost) × 3`. |
| `staminaCost` | int      | Stamina to invoke.                                                      |
| `effects`     | string[] | Optional structured effect tags consumed by the simulator.              |

## See also

- [Combat system explanation](../explanation/combat-system.md).
- [Combat simulator explanation](../explanation/combat-simulator.md).
- [Character schema](character-schema.md) — where `specialCombatAbilities` and equipped armour live.
