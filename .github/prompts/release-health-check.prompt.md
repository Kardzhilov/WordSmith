---
description: "Run a WordSmith release-readiness health check across lint, build, tests, docs, security, and known risks."
agent: "Swarm Coordinator"
argument-hint: "Describe the release, branch, tag, or scope to check"
tools: [read, search, execute, web, agent, todo]
---
Coordinate a release health check for WordSmith.

Check:
- `npm run lint`
- `npm run build`
- affected backend and frontend tests
- docs impact
- security-sensitive changes
- dependency risk
- unresolved `AI_Notes/` blockers

Summarize pass/fail/skipped gates, residual risks, and recommended release blockers.
