---
description: "Use when editing game-rules logic, combat math, threat calculations, bestiary data, species data, or generated rules assets."
applyTo: "packages/frontend/src/logic/**/*.ts, packages/frontend/src/data/**, scripts/combat-sim/**/*.ts, scripts/**/*.cjs"
---
# Game Rules Standards

- Keep rules logic pure, deterministic, and framework-free.
- Do not hardcode threat math. Use `packages/frontend/src/data/threatConfig.json` and related config/data sources.
- Generated bestiary/rules outputs must be deterministic and reproducible from source data.
- Add focused tests for rules behavior, edge cases, and regression cases before changing calculations.
- Use the combat simulator for balance-sensitive changes and record commands/results in `AI_Notes/`.
- Keep UI presentation separate from rules decisions so rules remain testable outside React.
