---
name: refactor
description: "Use for behavior-preserving WordSmith refactors that improve maintainability, type safety, boundaries, or testability without changing user behavior."
argument-hint: "Describe the code to refactor"
---
# Refactor

Use this skill for focused, behavior-preserving improvements.

## Rules

- Preserve external behavior unless the user explicitly requested a behavior change.
- Prefer small steps with tests green between meaningful changes.
- Do not mix unrelated cleanup into feature or bug work.
- Keep package boundaries intact: frontend UI, frontend logic, backend API, shared contracts, and scripts each have their own responsibilities.
- Improve type safety without introducing `any`.
- If behavior might change, switch to the `tdd-workflow` skill and prove the intended behavior with a failing test first.

## Good Targets

- Extract pure helpers from large components or services.
- Remove duplication when the shared abstraction is clearer than repeated code.
- Rename unclear symbols using semantic rename where available.
- Move game-rules logic out of React code into `packages/frontend/src/logic/`.
- Strengthen API contract usage across frontend/backend.

## Verification

Run the narrowest affected tests first, then `npm run lint` and `npm run build` before done. Record results in `AI_Notes/implementation/` or `AI_Notes/testing/` for multi-step refactors.
