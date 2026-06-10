---
description: "Run a targeted WordSmith security review for auth, cookies, validation, secrets, dependencies, or workflows."
agent: "Security Reviewer"
argument-hint: "Describe the files, flow, dependency update, or PR to review"
tools: [read, search, execute, web, todo]
---
Run a targeted WordSmith security review.

Focus on:
- auth and authorization boundaries
- JWT access and refresh token behavior
- HttpOnly cookie scope
- validation and injection risks
- secrets and logging
- dependency and GitHub Actions risk

Record multi-step findings in `AI_Notes/security/` and return a verdict with severity-ranked findings.
