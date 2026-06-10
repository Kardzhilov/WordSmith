---
description: "Use when writing tests, fixing bugs, adding behavior, changing logic, or validating implementations. Enforces WordSmith TDD workflow."
applyTo: "packages/**/*.ts, packages/**/*.tsx, scripts/**/*.ts"
---
# Testing And TDD Standards

- Code changes require TDD: write or update a failing test first, run it, verify it fails for the expected reason, implement the smallest fix, then verify green.
- Record Red-Green evidence in `AI_Notes/implementation/` or the relevant testing note: command, failure summary, implementation summary, and passing command.
- For pure documentation/config-only changes, explain why no behavior test applies.
- Prefer tests that verify user-observable or domain behavior, not implementation details or mocks.
- Do not add production methods, IDs, routes, or debug flags solely for tests.
- Backend tests: `npm -w @wordsmith/backend run test`.
- Frontend e2e tests: `npm -w @wordsmith/frontend run test`.
- Full gates before done: `npm run lint`, `npm run build`, affected tests, and visual inspection for UI changes.
