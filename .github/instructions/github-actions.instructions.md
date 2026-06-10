---
description: "Use when editing GitHub Actions workflows, Copilot setup steps, dependabot verification, or CI automation."
applyTo: ".github/workflows/**/*.yml, .github/workflows/**/*.yaml, .github/dependabot.yml"
---
# GitHub Automation Standards

- Use Node 22 for WordSmith workflows unless a job explicitly tests another supported runtime.
- Prefer `npm ci` in CI and preserve npm workspace commands from the root package.
- Core CI gates are `npm run lint`, `npm run build`, affected test suites, and Playwright browser install before frontend e2e tests.
- Keep workflow permissions minimal. Start with `contents: read` unless a job needs more.
- Dependabot verification should inspect dependency risk, run full lint/build gates, and run affected tests before declaring updates safe.
- Do not put secrets in workflow files; use GitHub secrets and environment protection when needed.
