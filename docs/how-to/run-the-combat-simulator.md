---
title: Run the combat simulator
summary: Invoke the Monte Carlo balance simulator with party JSON and (optionally) a target monster rank.
mode: how-to
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Run the combat simulator

## Before you start

- The repo's dependencies are installed (`npm install`).
- You have a directory containing character JSON files for the party side. Either:
  - Export real characters via `GET /api/auth/me/export` and split the `characters` array into per-character files, or
  - Hand-author character JSON matching the [character schema](../reference/character-schema.md) — the simulator's required-field list is at the top of [`scripts/combat-sim/README.md`](../../scripts/combat-sim/README.md).

The simulator does **not** read from the database. It needs JSON on disk.

## 1. Pick the enemies

Either point at an existing monster JSON folder:

```bash
npm run combat-sim -- -c ./party/ -m ./packages/frontend/src/data/monsters/E/
```

Or have the simulator generate monsters at a target rank:

```bash
npm run combat-sim -- -c ./party/ -g E -n 3 -i 500
```

Flags:

- `-c, --characters <dir>` (required) — party-side character JSONs.
- `-m, --monsters <dir>` — explicit monster JSONs.
- `-g, --generate <RANK>` — synthesise monsters at this rank.
- `-n, --monster-count <n>` — how many monsters (default = party size).
- `-i, --iterations <n>` — battles to simulate (default 1000).

Provide `-m` or `-g`, or both.

## 2. Read the output

The default output is a single block per run:

```text
Party win:  72.4%
Enemy win:  24.0%
Draws:       3.6%
Avg rounds:  6.1

Per-combatant averages:
  Aria      — dmg dealt 41.2, taken 8.7, hit rate 0.61, survived 89%
  ...
```

For a sample battle log, add `-v`:

```bash
npm run combat-sim -- -c ./party/ -g E -i 10 -v
```

The first battle prints turn-by-turn (helpful when results don't match your intuition).

## 3. Calibration sweeps

Find the value of a stat that produces a target win rate:

```bash
# 1D sweep
npm run combat-sim -- -c ./party/ -g F -n 2 \
  --sweep defense --sweep-min 15 --sweep-max 50 --sweep-step 5

# 2D grid
npm run combat-sim -- -c ./party/ -g E -n 2 --actions-override 4 \
  --sweep defense --sweep-min 30 --sweep-max 70 --sweep-step 5 \
  --sweep2 hp --sweep2-min 15 --sweep2-max 35 --sweep2-step 5
```

Sweepable stats: `defense`, `hp`, `tohit`, `damage`, `actions`.

## 4. Average across runs

When monster generation has variance and you want the rank-level number rather than the specific-monster one:

```bash
npm run combat-sim -- -c ./party/ -g D -n 2 -i 500 -r 20
```

`-r 20` regenerates the monster set 20 times and averages the per-run win rates.

## 5. Use the makefile shortcut

```bash
make sim ARGS="-c ./party/ -g D -n 3 -i 500"
```

Equivalent to the long form.

## What the simulator does **not** model

- The downed mechanic (down = dead).
- Buff / debuff special abilities.
- Movement and positioning (everyone is in melee).

Documented in [combat simulator explanation](../explanation/combat-simulator.md) — the omissions exist so the win-rate signal stays interpretable.

## See also

- [scripts/combat-sim/README.md](../../scripts/combat-sim/README.md) — full flag reference.
- [Combat simulator explanation](../explanation/combat-simulator.md).
- [Threat calculation](../explanation/threat-calculation.md) — what to calibrate against.
- [Combat system](../explanation/combat-system.md) — rules the sim implements.
