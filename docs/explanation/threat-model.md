---
title: Threat model
summary: Security posture — what the backend defends against, what it explicitly does not, and how the controls map to OWASP Top 10.
mode: explanation
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Threat model

> [!NOTE]
> *Threat* here means *security threat*, not monster threat. For the monster formula see [threat calculation](threat-calculation.md).

WordSmith stores account credentials, character sheets, party data, custom monsters, and portrait images. The most consequential losses would be (in order): leaked passwords (cross-site reuse), session hijack, and bulk data exfiltration. This page documents the controls that mitigate each, and the categories the system explicitly does not defend against.

## Assets

| Asset                       | Sensitivity | Where it lives                                                        |
| --------------------------- | ----------- | --------------------------------------------------------------------- |
| Email + bcrypt password hash | High       | `User.passwordHash` (Postgres)                                        |
| Refresh tokens (hashed)     | High        | `RefreshToken.tokenHash` (Postgres)                                   |
| Access tokens (JWT)         | Medium      | Frontend memory only — never persisted                                |
| Character + party data      | Medium      | `Character`, `Party`, etc. (Postgres)                                 |
| Portrait images             | Low–Medium  | `PORTRAIT_STORAGE_DIR` filesystem volume                              |
| Share tokens                | Low         | `SharedStats.shareToken` — capability for a single character snapshot |
| Email content (verification, reset) | Medium | SMTP transit + Mailpit in dev                                  |

## Trust boundary

```mermaid
flowchart LR
  user["Browser (untrusted)"] -- "/api/* JSON, cookies" --> api["Backend (trusted)"]
  api -- "Prisma queries" --> db["Postgres (trusted)"]
  api -- "nodemailer" --> smtp["SMTP relay (trusted)"]
  api -- "fs r/w" --> portraits["Portrait volume (trusted)"]
```

Everything the browser sends is hostile until proven otherwise. The browser holds the access token in memory and the refresh cookie in the cookie jar — both are exposed to an XSS-in-the-SPA, mitigated as below.

## Controls by category

### A01 — Broken access control

- Every domain router calls `router.use(requireAuth, requireVerified)` ([middleware/auth.ts](../../packages/backend/src/middleware/auth.ts)).
- Every list / read / write scopes by `req.user.sub` (no admin override).
- Party visibility uses an explicit `assertMember` / `assertCreator` / `assertCreatorOrAdmin` helper per write.
- Sharing reads are tokenised — possession of the token grants read; no implicit cross-user access.

### A02 — Cryptographic failures

- Passwords stored as bcrypt hashes (`bcrypt` v6, cost factor library default).
- JWTs signed HS256; secrets must be ≥ 32 chars (`zod` validation at boot).
- Refresh tokens hashed (sha-256) before storage — a DB leak does not reveal cookie values.
- Cookies use `HttpOnly`, `SameSite=Lax`, optional `Secure` (`COOKIE_SECURE=true` in production).
- TLS is **not** terminated inside the backend container — relies on a reverse proxy / load balancer in front.

### A03 — Injection

- All query construction goes through Prisma — no raw SQL except the health-check `SELECT 1`.
- Bodies validated with Zod; opaque JSON columns are stored as-is but never interpolated into anything executable.
- Filenames written under `PORTRAIT_STORAGE_DIR` are derived from `character.id` (UUID), never from request input.

### A04 — Insecure design

- Email verification gates all domain endpoints (`requireVerified`). A compromised registration cannot proceed without inbox access.
- Refresh-token rotation detects re-use: the second use of a token gets `401` because the row was already revoked.
- Forgot-password responses are constant-time-ish (always `202`) to prevent account enumeration.

### A05 — Security misconfiguration

- `helmet` adds defaults: `Content-Security-Policy`, `X-Content-Type-Options`, etc.
- `x-powered-by` is disabled.
- CORS allows exactly **one** origin (`FRONTEND_ORIGIN`); `credentials: true` for the cookie.
- `express.json` body limit is 2 MB; multipart limit on portraits is 10 MB hard cap.

### A06 — Vulnerable components

- Direct dependencies are recent (Express 5, Prisma 7, React 19, Vite 8).
- `npm audit` should be run before each release; no automated gate yet.

### A07 — Identification and authentication failures

- Per-(IP, email) rate limit (`RATE_LIMIT_AUTH_MAX`, default 100/15min) on `/api/auth/*`.
- In-process lockout: 8 failed logins per email in 15 minutes → 15-minute lock.
- `forgot-password` and `resend-verification` carry an extra 5/hour cap.
- Successful password reset revokes every refresh token for that user — drops every active session.

### A08 — Software and data integrity failures

- Database migrations are immutable post-merge (Prisma).
- Backend bundle is reproducible from `package-lock.json`; frontend bundle from the same lockfile + `npm-run-all` orchestration.
- No remote code loading at runtime.

### A09 — Logging and monitoring failures

- `pino-http` logs every request with method, path, status, and durations.
- Errors thrown from handlers flow through `errorHandler` and are logged with stack at `error` level.
- No central log aggregation in-tree; a deployment-side concern.

### A10 — SSRF

- The only outbound network call is to SMTP. Hostnames are taken from env, never request input.
- No URL fetching on behalf of users.

## XSS — the residual risk

A successful XSS in the SPA could:

- Read the in-memory access token (≤ 15 min usefulness; expires).
- Issue arbitrary `fetch('/api/*')` calls as the user (the cookie travels for `/api/auth/*` only, but the bearer token works everywhere).
- *Not* read the refresh cookie (HttpOnly).
- *Not* call `/api/auth/refresh` to keep the session alive past the next page reload — the cookie is `SameSite=Lax`, so the SPA's refresh works because it is same-site, but an off-site iframe cannot replay it.

The mitigations are React's default escaping, no `dangerouslySetInnerHTML` in normal code paths, CSP defaults from `helmet`, and not loading remote third-party scripts.

## Things WordSmith does **not** defend against

Explicitly out of scope:

- **A compromised host.** Filesystem access reads bcrypt hashes (still salted-and-stretched) and portrait files.
- **A compromised SMTP relay.** Verification and reset tokens transit through it; the relay sees them. Use a trustworthy relay.
- **Targeted denial of service.** Rate limits cover casual abuse; bandwidth-level DoS is a network / WAF concern.
- **An adversarial party member.** Members can see each other's character data; the GM trust model assumes good-faith collaborators within a party.
- **Stolen share tokens.** Tokens *are* capabilities. Anyone with `wS_…` can read the snapshot until the owner deletes the share.

## See also

- [Authentication](authentication.md) — sequence diagrams and TTLs.
- [API reference](../reference/api/index.md) — error envelopes and rate limits.
- [Runbook: JWT secret rotation](../runbooks/jwt-secret-rotation.md).
- [Runbook: incident — auth lockout](../runbooks/incident-auth-lockout.md).
- [.github/instructions/security.instructions.md](../../.github/instructions/security.instructions.md).
