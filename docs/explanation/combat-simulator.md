---
title: Combat simulator
summary: A Monte Carlo CLI that batches party-vs-monsters battles to surface win rates and calibrate threat numbers.
mode: explanation
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Combat simulator

The combat simulator is a TypeScript CLI under [`scripts/combat-sim/`](../../scripts/combat-sim/). It loads real character JSON, optionally generates monsters at a target rank, and runs hundreds or thousands of mock battles to produce a win-rate distribution. It is the primary tool for calibrating the threat-calculation weights and for asking *"is this encounter actually hard?"* without rolling dice for an hour.

The CLI's flag reference lives in [`scripts/combat-sim/README.md`](../../scripts/combat-sim/README.md). This page explains the design and what to use it for.

## When to reach for it

- After editing [`threatConfig.json`](../reference/threat-config.md) — sanity-check that intended-difficulty monsters still produce intended win rates.
- When designing a new monster — point the sim at your party and read off the % chance of a wipe.
- When tweaking species starting stats or a level-up reward — verify the impact at a few rank crossings.
- As a 2D sweep: find the `(defense, hp)` pair that makes a target encounter hit ~50% party win rate.

## Architecture

```mermaid
flowchart LR
  args[CLI args] --> main[main.ts]
  chars[party *.json] --> main
  monsters[monster *.json] --> main
  rank["-g RANK"] --> gen[generate monsters]
  gen --> main
  main --> loop["battleLoop (×iterations)"]
  loop --> ai[AI heuristics]
  loop --> rules[combat rules]
  loop --> stats[per-battle stats]
  stats --> report[aggregate report]
```

Each iteration is a fresh battle with the same combatants. Within a battle, the round/turn loop calls into the same combat-rules logic the Initiative Tracker uses (stamina-to-action mapping, defend mechanics, special-ability hit formula). The AI side chooses actions; the rules side resolves them.

## AI heuristics

Documented in the simulator README, summarised here:

1. **Catch breath** if the next turn would have ≤ 1 actions.
2. **Defend** if HP < 25% and multiple enemies remain.
3. **Attack** with the option (weapon or special ability) that has the best expected DPS at current stamina.
4. **Focus-fire** the enemy with the lowest current HP.
5. **Reserve stamina** unless an attack would finish an enemy.

These are intentionally crude. The point is a *consistent* opponent across runs, not a great one. If real play diverges sharply from sim results, the heuristics are usually the gap to close.

## What the simulator deliberately doesn't model

To keep the win-rate signal interpretable, the simulator omits:

- **The downed mechanic.** Down = dead. Real combat has death saves and revives; modelling them muddies the rounds-to-resolution metric.
- **Buff / debuff special abilities.** Stat-modifying abilities require generic effect-stacking infrastructure that hasn't been built yet.
- **Movement and positioning.** Everyone is in melee. AoE abilities hit up to 3 enemies regardless of geometry.

These omissions are tracked in [combat system § what the simulator doesn't model](combat-system.md#what-the-simulator-deliberately-doesnt-model).

## Output shape

Every run prints:

- Aggregate battle outcomes: party-win %, enemy-win %, draw %, average rounds.
- Per-combatant averages: damage dealt / taken, hit / miss rates, ability usage, survival rate, ending HP.

In verbose mode (`-v`) the first battle of the run is printed turn-by-turn, useful when a sweep gives a result that seems wrong.

## Calibration sweeps

The CLI supports 1D and 2D sweeps over a single stat (`defense`, `hp`, `tohit`, `damage`, `actions`):

```bash
npm run combat-sim -- -c ./party/ -g E -n 2 \
  --sweep defense --sweep-min 30 --sweep-max 70 --sweep-step 5
```

For each value the sim runs `--iterations` battles and prints the win-rate at that point. The numbers fall in `~5%` bands at 500 iterations — that's enough precision for "is the curve where it should be?" but not enough for fine-tuning beyond a single point of percentage. Bump iterations for sharper answers.

The user's running calibration notes live in `/memories/repo/combat-sim-calibration.md` (workspace-scoped). Public lessons-learned should be promoted here over time.

## Multi-run mode

`-r <n>` averages results across `n` independent monster generations. Use this when monster generation itself has variance (e.g. random `attacks`) and you want the rank-level number rather than the specific-monster number.

## Relationship to threat calculation

The simulator does *not* import the threat formula directly. Threat is a heuristic; the simulator is ground truth (within its omissions). The workflow is:

1. Adjust [`threatConfig.json`](../reference/threat-config.md) so the threat number *predicts* sim win rate.
2. Run the bestiary generator so the new threat numbers are visible.
3. Spot-check with sims at a few ranks to confirm the prediction.
4. Commit `threatConfig.json` + regenerated bestiary in the same change.

## See also

- [Combat simulator README](../../scripts/combat-sim/README.md) — flags and examples.
- [Combat system](combat-system.md) — rules the sim implements.
- [Threat calculation](threat-calculation.md) — formula the sim helps calibrate.
- [How to run the combat simulator](../how-to/run-the-combat-simulator.md).
