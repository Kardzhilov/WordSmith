---
title: Threat calculation
summary: How WordSmith computes a monster's threat level from a config-driven weighted formula; supersedes the pre-2026 description.
mode: explanation
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Threat calculation

> [!NOTE]
> This page supersedes [old_docs/threat-calculation.md](../../old_docs/threat-calculation.md). The original is retained for historical reference but new readers should land here.

Every monster carries a single integer **threat level** that the GM tooling uses to gauge difficulty and the combat simulator uses for calibration. The number is never stored — it is computed on demand from the monster's stats and a small weights file.

The function and config live in two places:

- TypeScript: [`packages/frontend/src/logic/utils/threatCalculation.ts`](../../packages/frontend/src/logic/utils/threatCalculation.ts) (used by the SPA).
- CommonJS twin used by the build-time bestiary generator.
- Config: [`packages/frontend/src/data/threatConfig.json`](../../packages/frontend/src/data/threatConfig.json) — see [reference/threat-config.md](../reference/threat-config.md) for every field.

The two implementations import the same JSON, so frontend and bestiary stay in lockstep without manual syncing.

## Formula

The function is small enough to read directly:

```ts
let baseThreat =
    (monster.health  * config.healthWeight) +
    (monster.defense * config.defenseWeight) +
    (monster.actions * config.actionsWeight) +
    (monster.speed   * config.speedWeight * config.speedMultiplier);

const attackThreat = monster.attacks.reduce((sum, a) =>
  sum + a.exertion * config.attackExertionMultiplier, 0);
baseThreat += attackThreat * config.attacksWeight;

baseThreat += monster.immunities.length  * config.immunitiesWeight;
baseThreat += (monster.weaknesses?.length  ?? 0) * config.weaknessesWeight;
baseThreat += (monster.resistances?.length ?? 0) * config.resistancesWeight;

const abilityCount = monster.specialAbilities?.length ?? 0;
baseThreat += abilityCount * config.specialAbilitiesMultiplier * config.specialAbilitiesWeight;

baseThreat *= config.sizeModifiers[monster.size] ?? 1.0;
baseThreat *= config.rankModifiers[monster.rank] ?? 1.0;

return Math.max(1, Math.round(baseThreat));
```

In one sentence: sum a weighted contribution from each stat, multiply by per-attack exertion, add per-tag damage-type contributions, multiply the whole thing by a size factor then a rank factor, round to the nearest integer with a minimum of 1.

## Worked examples

Using the defaults at the time of writing (`healthWeight 0.3`, `defenseWeight 0.2`, `actionsWeight 3`, `speedWeight 0.4 × speedMultiplier 0.1`, `attackExertionMultiplier 2 × attacksWeight 1`, `immunitiesWeight 10`, `weaknessesWeight -5`, `resistancesWeight 8`, `specialAbilitiesMultiplier 2 × specialAbilitiesWeight 4`, `size Small=0.8`, `rank E=1.0`):

### Goblin (Small, E)

```text
health=15, defense=4, actions=3, speed=6
attacks=[{exertion:1}], immunities=[], specialAbilities=[]

base   = 15·0.3 + 4·0.2 + 3·3 + 6·0.4·0.1 = 4.5 + 0.8 + 9 + 0.24 = 14.54
attack = 1·2 · 1 = 2          → 16.54
size   ×0.8                   → 13.23
rank   ×1.0                   → 13.23
threat = round(max(1, 13.23)) = 13
```

### Boss (Huge, B) with two specials and a fire immunity

```text
health=80, defense=12, actions=5, speed=8
attacks=[{exertion:2},{exertion:3}], immunities=["Fire"],
specialAbilities=["Frost Aura","Roar"]

base   = 80·0.3 + 12·0.2 + 5·3 + 8·0.4·0.1 = 24 + 2.4 + 15 + 0.32 = 41.72
attack = (2·2 + 3·2)·1 = 10                 → 51.72
imm    = 1·10                                → 61.72
abil   = 2·2·4 = 16                          → 77.72
size   ×1.6                                  → 124.35
rank   ×3.0                                  → 373.06
threat = 373
```

The non-linear jump between the goblin and the boss is dominated by the size × rank product, by design.

## Why this shape

- **Per-stat weights are linear.** Easy to reason about, easy to tweak in playtests.
- **Attack contribution multiplies exertion, not damage.** Damage dice are noisy and creature-specific; exertion is a uniform proxy for "how often can this thing actually swing".
- **Immunities are heavily weighted (+10 each by default).** A single elemental immunity often forces a party to change tactics.
- **Weaknesses subtract (−5 each by default).** A party that knows the weakness can exploit it; we don't double-count "fair fights".
- **Special abilities use multiplier × count × weight.** Two separate knobs make it possible to tune frequency-of-trigger vs raw count.
- **Size and rank are multiplicative at the end.** Keeps F-rank chickens from competing with S-rank bosses in the same range and reflects that bigger creatures hit *and* absorb more.

## Where the result is used

- **Bestiary generator.** `generateBestiary.cjs` computes the threat for every monster and stamps it onto the rendered markdown page. Re-run with `make beasts` or `npm -w @wordsmith/frontend run generate-bestiary` after any edit.
- **Custom monster form.** `MonsterForm.tsx` calls `calculateThreatLevel` live so the GM sees the impact of stat changes immediately.
- **Combat simulator.** Threat is used as a tie-breaker when generating random monsters at a target rank; see [combat simulator](combat-simulator.md).

## Editing the weights

1. Edit [`packages/frontend/src/data/threatConfig.json`](../../packages/frontend/src/data/threatConfig.json).
2. Run `make beasts` to refresh the rendered bestiary.
3. Re-run any in-flight calibration sweeps so old numbers do not get committed alongside new weights.
4. Commit the JSON change and the regenerated bestiary in the same commit.

## See also

- [Threat configuration reference](../reference/threat-config.md) — every field and default.
- [Monster data format](../reference/monster-data-format.md) — the source fields the formula reads.
- [Combat simulator](combat-simulator.md) — how to calibrate weights against simulated battles.
- [Bestiary generation](bestiary-generation.md) — pipeline that consumes the formula.
- [ADR 0012](../adr/0012-config-driven-threat-calculation.md).
