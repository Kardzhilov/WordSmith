---
title: 0012 — Config-driven threat calculation
status: accepted
date: 2026-06-10
deciders: [wordsmith-maintainers]
---

# 0012 — Config-driven threat calculation

## Context

The threat formula is the single most playtest-sensitive piece of code in the app. Three call sites consume it:

- The custom-monster form (real-time threat preview, TypeScript).
- The bestiary generator (build-time threat stamping, CommonJS).
- The combat simulator (calibration sweeps, TypeScript).

Earlier iterations had the weights hardcoded in two different files (a TS and a CJS twin). Calibration consistently produced ratios like *"OK but a goblin should be threat 12, not 14"* — and the fix would land in one file but not the other.

## Decision

**We will store every weight, multiplier, size factor, and rank factor in a single JSON file**, [`packages/frontend/src/data/threatConfig.json`](../../packages/frontend/src/data/threatConfig.json), and import it from both the TypeScript and CommonJS implementations of the threat formula. The formula code is unaware of specific weight values — it reads them all from the config.

The shape is documented in [reference/threat-config.md](../reference/threat-config.md). The formula is documented in [explanation/threat-calculation.md](../explanation/threat-calculation.md).

We will not embed the formula's *structure* in the config — that stays in code. The config holds only the numeric knobs.

## Consequences

**Positive**

- A single edit in `threatConfig.json` updates the SPA, the bestiary generator, and the simulator without touching code.
- Calibration sweeps are easy to commit: weights change → bestiary regenerates → sim re-runs.
- New contributors do not need to read the formula to tune a stat.

**Negative**

- Structural changes (a new weighted factor) require touching both the TS and CJS formula files. Two-file change discipline applies.
- JSON does not allow comments — the rationale for each weight lives in the [reference page](../reference/threat-config.md) instead.

**Neutral**

- Storing the JSON inside the frontend package (not `packages/shared`) was a deliberate convenience choice: the only consumer outside the SPA is the build script in the same package and the simulator that already imports frontend files.
