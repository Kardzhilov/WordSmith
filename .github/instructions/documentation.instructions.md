---
description: "Use when code changes may require docs updates, ADRs, runbooks, configuration reference changes, API docs, or contributor guidance."
applyTo: "docs/**/*.md, README.md, Maintenance.md, AGENTS.md, .github/**/*.md, packages/shared/src/apiContracts.ts, .github/workflows/**/*.yml"
---
# Documentation Standards

- Update docs when behavior, setup, configuration, API contracts, security posture, workflows, or operational procedures change.
- Keep documentation close to its audience: tutorials for walkthroughs, how-to for tasks, reference for exact facts, explanation for architecture, runbooks for operations, ADRs for durable decisions.
- When API contracts change, update `docs/reference/api/` or linked API docs if present, plus relevant examples.
- When environment variables or setup commands change, update `docs/reference/configuration.md` and `docs/tutorials/getting-started.md` as needed.
- Do not duplicate large source details in docs. Link to canonical files and summarize behavior.
- Record docs impact analysis and evidence in `AI_Notes/docs/` for multi-step changes.
