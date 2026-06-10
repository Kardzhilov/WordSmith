---
description: "Verify a merged Dependabot update with dependency risk classification, gates, tests, and evidence."
agent: "Dependabot Verifier"
argument-hint: "Reference the Dependabot PR, dependency group, or merge commit"
tools: [read, search, execute, web, agent, todo]
---
Verify the Dependabot update.

Use the `dependabot-verification` skill:
- Inspect manifests, lockfiles, and workflow changes.
- Classify dependency risk.
- Read changelogs for medium/high-risk updates when practical.
- Run appropriate install, lint, build, and test gates.
- Record evidence in `AI_Notes/dependabot/`.
- Escalate failures to Implementer and security-sensitive updates to Security Reviewer.
