---
title: Combat system
summary: Turn order, action economy, stamina, damage types, the downed mechanic, and where each rule lives in code.
mode: explanation
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Combat system

WordSmith combat is a turn-based, stamina-driven exchange between any number of combatants. There is no spatial grid in the SPA — the Initiative Tracker treats positioning as "theatre of mind" — but the simulator and the AI heuristics inside it explicitly assume melee range. This page explains the rules layer so the UI and the simulator stay in sync.

## Turn order

A `CombatSession` ([reference/data-model.md](../reference/data-model.md)) is a flat list of `participants` with an order index. The GM seeds the list by adding PCs (from `LinkedCharacter` or party members) and monsters (from the static bestiary or `CustomMonster`). The Initiative Tracker advances `currentParticipantId` round-robin; the `round` counter ticks when the index wraps.

Each session is a **singleton per user** in the backend — overwriting starts a new encounter. See [API — Combat](../reference/api/combat.md).

## Stamina drives the action economy

Every combatant has `currentStamina` and `maxStamina`. The number of actions available *this turn* is derived from `currentStamina` via [`actionCount.ts`](../../packages/frontend/src/logic/combat/actionCount.ts) and [`actionCount.json`](../reference/combat-data.md#actioncountjson):

| Stamina | Actions |
| ------- | ------- |
| 0       | 0       |
| 1–3     | 1       |
| 4–6     | 2       |
| 7–9     | 3       |
| 10+     | 4       |

Attacks and special abilities cost stamina (`weapon.cost` and `ability.staminaCost`). The **Rest** action recovers ¼ of `maxStamina` (½ if the combatant rested last turn too) — the simulator's AI uses this to decide when to "catch breath" before being action-starved.

## Standard actions

Defined in [`standardActions.json`](../reference/combat-data.md). Every combatant has access to:

- **Attack** — spend stamina equal to the weapon's `cost`, roll d100 + `toHit` versus the target's `defense`.
- **Defend** — +10 defense until the start of the combatant's next turn; if a shield is equipped, the shield's `bonusOnDefend` stacks instead.
- **Dash** — move twice this action.
- **Rest** — recover stamina (see above).
- **Use Special Ability** — spend `ability.staminaCost`; the hit modifier formula is `(level − ability.cost) × 3`, reduced by the channeling stone if applicable.

The UI exposes these as buttons in the Initiative Tracker; the simulator mirrors them in its decision loop.

## Damage types, immunities, weaknesses, resistances

A monster's `immunities`, `weaknesses`, and `resistances` are arrays of damage-type strings (e.g. `"Fire"`, `"Slashing"`). When an attack carries a damage type:

- **Immunity** — the attack deals 0 damage; the simulator stops re-attempting the same option after the first immunity hit.
- **Weakness** — extra damage applied at the rule-book multiplier.
- **Resistance** — damage reduced.

For characters, only modifiers from inventory and active conditions impose these tags. The threat-calculation formula counts immunities/weaknesses/resistances as a contribution to threat — see [threat calculation](threat-calculation.md).

## The downed mechanic

When `currentHealth` drops to or below 0, the combatant is *downed* — they no longer take turns but are not dead. On each of their would-be turns they roll a death save:

- **Characters** roll d10 versus their `regenerationRate`. Success: they recover 1 HP and rejoin the round.
- **Monsters** roll d10 versus the monster's `restCheck` field.

A configurable number of consecutive failures means death. The **combat simulator deliberately omits this nuance**: once downed, you are dead. The omission is documented in [combat simulator](combat-simulator.md) and is one of two intentional simplifications (the other is buff/debuff special abilities).

## Status effects

The simulator's status-effect engine ticks durations down by round; UI exposure is partial. Effects are tracked per combatant in `participants[i].statusEffects: { name, duration, modifier }[]`. Effects are additive on the base stat they target (`defense`, `speed`, `damage`).

## Where each rule lives

| Concern                                 | File                                                                                       |
| --------------------------------------- | ------------------------------------------------------------------------------------------ |
| Stamina → action count                  | [`packages/frontend/src/logic/combat/actionCount.ts`](../../packages/frontend/src/logic/combat/actionCount.ts) |
| Standard actions catalogue              | [`packages/frontend/src/data/combat/standardActions.json`](../../packages/frontend/src/data/combat/standardActions.json) |
| Weapon stats                            | [`basicWeapons.json`](../../packages/frontend/src/data/combat/basicWeapons.json) + character `proficientWeapons` |
| Armor / shield stats                    | [`basicArmor.json`](../../packages/frontend/src/data/combat/basicArmor.json), [`basicShields.json`](../../packages/frontend/src/data/combat/basicShields.json) |
| Special abilities                       | [`combat/specialAbility/`](../../packages/frontend/src/data/combat/specialAbility/) + character `specialCombatAbilities` |
| Session persistence                     | [`packages/backend/src/routes/combat.ts`](../../packages/backend/src/routes/combat.ts)     |
| Initiative Tracker UI                   | [`packages/frontend/src/components/GameMasterComponents/InitiativeTracker/`](../../packages/frontend/src/components/GameMasterComponents/InitiativeTracker/) |
| Simulator AI                            | [`scripts/combat-sim/`](../../scripts/combat-sim/)                                         |

## What the simulator deliberately doesn't model

The combat simulator is a balance tool, not a fidelity tool. It explicitly skips:

- **The downed mechanic.** Down = dead. Avoids inflating sim length on death saves that mostly even out.
- **Buff / debuff special abilities.** Stat-modifying abilities are too complex to model generically and will be added later.
- **Movement and ranges.** Everyone is in melee. AoE abilities are assumed to hit up to 3 enemies.

These omissions exist so the simulator's `threat × battles → win-rate` curve stays interpretable. See [combat simulator](combat-simulator.md).

## See also

- [Combat data reference](../reference/combat-data.md) — every JSON dataset.
- [Combat simulator](combat-simulator.md) — calibrate the rules against batch battles.
- [Threat calculation](threat-calculation.md) — how immunities and special abilities flow into a single number.
- [Character schema](../reference/character-schema.md) — fields the combat layer reads.
