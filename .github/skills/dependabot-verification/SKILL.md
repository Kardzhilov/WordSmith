---
name: dependabot-verification
description: "Use after Dependabot updates or dependency merges to inspect risk, run appropriate gates, and document verification evidence."
argument-hint: "Describe the dependency update, PR, or commit range"
---
# Dependabot Verification

Use this skill after merging or reviewing Dependabot updates.

## Risk Classification

Classify each dependency change:

- Low: patch/minor dev tooling with limited runtime impact.
- Medium: build, test, lint, Vite, TypeScript, Prisma, Playwright, or MUI changes.
- High: auth, crypto, Express, routing, database, security, GitHub Actions, major versions, or lockfile churn that crosses many packages.

## Procedure

1. Inspect changed manifests and lockfiles.
2. Identify package groups affected by Dependabot.
3. Read release notes/changelogs for medium and high risk packages when practical.
4. Run `npm ci` if dependencies changed locally.
5. Run `npm run lint`.
6. Run `npm run build`.
7. Run affected tests:
   - Backend: `npm -w @wordsmith/backend run test`
   - Frontend e2e: `npm -w @wordsmith/frontend run test`
8. For GitHub Actions updates, validate workflow syntax and permissions.
9. Record findings and commands in `AI_Notes/dependabot/`.

## Output

Provide:

- Dependency summary.
- Risk classification.
- Commands run and outcomes.
- Failed or skipped checks with reasons.
- Required follow-up fixes.
