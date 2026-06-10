---
description: "Improve or refactor WordSmith code while preserving behavior and keeping tests green."
agent: "Planner"
argument-hint: "Describe the code area and improvement goal"
tools: [read, search, edit, execute, todo]
---
Plan and execute a focused WordSmith improvement or refactor.

Rules:
- Preserve behavior unless the user explicitly requests a behavior change.
- If behavior changes, require TDD with failing-test evidence first.
- Keep scope narrow and avoid unrelated cleanup.
- Use the `refactor` skill for behavior-preserving work.
- Record multi-step notes in `AI_Notes/`.
- Run affected tests, lint, and build before completion.
