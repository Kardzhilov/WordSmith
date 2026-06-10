<!-- Based on: https://github.com/github/awesome-copilot/blob/main/instructions/security-and-owasp.instructions.md -->
---
applyTo: "src/**"
description: "Security best practices for WordSmith"
---

# Security Guidelines

Apply these security standards throughout the `src/` directory.

## Authentication & Authorization

- Use the native email/password auth flow exclusively; do not add third-party identity providers
- Hash passwords with bcrypt (cost ≥ 12) on the backend; never store plaintext or reversible forms
- Issue short-lived JWT access tokens (≤ 15 min) and longer-lived rotating refresh tokens stored in HttpOnly, Secure, SameSite=Strict cookies
- Rotate refresh tokens on every use and revoke the previous token; treat reuse as a session takeover and revoke the chain
- Gate protected routes behind email verification; do not issue sessions to unverified accounts
- Keep access tokens out of `localStorage`; hold them in memory and refresh via the cookie-bearing refresh endpoint

## Data Handling

- Validate and sanitize all user-provided input on the backend (zod or equivalent) before persisting
- Rely on React's built-in JSX escaping; never use `dangerouslySetInnerHTML` unless absolutely necessary
- When rendering Markdown content (e.g., rules pages), use a safe renderer and sanitize HTML output
- Treat data returned from the backend API as untrusted at the boundary — verify shape with shared contract types before use

## Environment & Secrets

- Never hardcode JWT secrets, database URLs, or SMTP credentials in source code
- Store all secrets in `.env` files (never committed to version control); document required variables in `.env.example`
- Use `VITE_` prefixed variables for client-side config only — anything sensitive belongs in the backend env
- Rotate `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` quarterly and after any suspected leak

## Dependency Security

- Audit dependencies regularly with `npm audit`
- Keep dependencies updated and review changelogs for breaking security changes
- Prefer well-maintained, widely-used packages; avoid dependencies with known CVEs

## Backend API

- Apply rate limiting to `/api/auth/*` endpoints; surface 429 responses to the client without leaking internals
- Use parameterized Prisma queries exclusively; never build SQL via string concatenation
- Return generic error messages for auth failures (don't distinguish "user not found" from "wrong password")
- Validate JSON payloads against shared contract schemas before touching the database

## Frontend Security

- Use Content Security Policy headers in production deployments
- Avoid `eval()` and dynamic code execution
- Do not expose stack traces or internal error details in the production UI
