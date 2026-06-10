---
name: repo-quality-gates
description: "Use before declaring WordSmith work complete. Runs or selects lint, build, tests, and visual checks for the affected layer."
argument-hint: "Describe the completed change and affected packages"
---
# Repo Quality Gates

Use this skill to choose and record verification before completion.

## Required Gates

Always run unless genuinely blocked:

- `npm run lint`
- `npm run build`

Run affected tests:

- Backend/API changes: `npm -w @wordsmith/backend run test`
- Frontend UI/user flows: `npm -w @wordsmith/frontend run test`
- Game rules or simulation changes: relevant tests plus `npm run combat-sim -- <args>` when balance-sensitive.

## UI Work

For UI work:

1. Start the dev server if needed with `npm run dev`.
2. Inspect the changed flow in the browser.
3. Capture visual notes or screenshots where helpful.
4. Verify keyboard accessibility for changed controls.

## Reporting

Record in `AI_Notes/<role>/`:

- Command.
- Pass/fail/skipped status.
- Key output or failure summary.
- Reason for any skipped gate.
- Remaining risk.
