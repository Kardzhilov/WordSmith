---
name: documentation-impact
description: "Use when checking whether code, dependency, API, setup, workflow, or behavior changes require documentation updates."
argument-hint: "Describe the change or commit range to assess"
---
# Documentation Impact

Use this skill after implementation, after a merge, or when asked whether docs need updating.

## Check Inputs

Inspect the change for:

- API contract changes in `packages/shared/src/apiContracts.ts`.
- Backend route, auth, validation, cookie, or error behavior changes.
- Frontend user-facing flow, terminology, or navigation changes.
- Environment variable, setup, Docker, Mailpit, or database changes.
- GitHub Actions, dependabot, or release workflow changes.
- Operational behavior that belongs in runbooks.
- Durable architecture decisions that deserve an ADR.

## Documentation Map

- Getting started: `docs/tutorials/getting-started.md`
- Architecture: `docs/explanation/architecture.md`
- Configuration: `docs/reference/configuration.md`
- API reference: `docs/reference/api/`
- Runbooks: `docs/runbooks/`
- Glossary: `docs/reference/glossary.md`
- Maintenance: `Maintenance.md`
- Agent workflow: `.github/COPILOT_CUSTOMIZATION.md`, `AGENTS.md`

## Procedure

1. Identify changed behavior and affected audience.
2. Decide whether docs need updates or explicitly record why not.
3. Update the smallest authoritative doc surface.
4. Keep prose factual and avoid duplicating source code.
5. Record the impact decision in `AI_Notes/docs/`.
6. Run docs-related checks if available; otherwise run lint/build when docs changes affect generated or linked app docs.

## Output

Report:

- Docs update required: yes/no.
- Files updated or reason skipped.
- Any follow-up docs debt.
