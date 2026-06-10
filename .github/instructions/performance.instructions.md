---
description: "Use when optimizing frontend rendering, backend queries, generated data, combat simulation, large lists, or build/runtime performance."
applyTo: "packages/frontend/src/**/*.ts, packages/frontend/src/**/*.tsx, packages/backend/**/*.ts, scripts/**/*.ts"
---
# Performance Standards

- Measure before optimizing. Capture the symptom, baseline, changed metric, and verification evidence in `AI_Notes/performance/`.
- Prefer simple data-shape and algorithm fixes before adding caching or memoization.
- In React, avoid broad state updates and unnecessary derived state. Use memoization only when it addresses a measured or obvious repeated-cost problem.
- For backend work, inspect Prisma query shape, relation loading, pagination, and transaction boundaries before changing architecture.
- Keep generated bestiary/rules data deterministic and build-friendly. Do not move heavy work into client runtime when it can remain build-time generated.
- Performance changes must preserve correctness tests and include a regression test when practical.
