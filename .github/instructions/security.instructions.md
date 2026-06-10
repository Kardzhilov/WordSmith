---
description: "Use when changing auth, authorization, cookies, validation, secrets, logging, dependency updates, data handling, or security-sensitive code."
applyTo: "packages/backend/**/*.ts, packages/frontend/src/**/*.ts, packages/frontend/src/**/*.tsx, package*.json, .github/workflows/**/*.yml"
---
# Security Standards

- Treat authentication, authorization, account management, password reset, email verification, and refresh-token rotation as high-risk areas.
- Validate and narrow all untrusted input before use. Prefer schema or explicit validation patterns already present in the backend.
- Never commit secrets, credentials, tokens, private keys, or real user data. Do not print them in logs or test output.
- Keep cookies HttpOnly and appropriately scoped. Preserve refresh-token path behavior unless a security review approves a change.
- Avoid information disclosure in errors. Return useful client errors without leaking internals, stack traces, tokens, or database details.
- For dependency changes, inspect changelogs and vulnerability notes when packages affect auth, crypto, routing, database, build tooling, or CI.
- Add or update security tests for auth bypasses, privilege boundaries, validation failures, and token/cookie flows.
