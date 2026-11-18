---
title: Authentication
summary: How WordSmith authenticates users with email and password, JWT access tokens in memory, and rotating refresh cookies scoped to /api/auth.
mode: explanation
status: stable
last_updated: 2026-11-18
owners: [wordsmith-maintainers]
---

# Authentication

WordSmith uses **native email + password authentication**. The backend hashes passwords with bcrypt and issues an HS256-signed JWT *access token* on login. A separate HS256-signed JWT *refresh token* is delivered as an HttpOnly cookie scoped to `/api/auth`. A normal call to `POST /api/auth/refresh` rotates the refresh token: the old row is revoked and a new one is inserted. A bounded retry after a lost response reissues that same replacement instead.

The choice of "short-lived access token in memory + long-lived rotating refresh cookie" is the dominant pattern for SPA + REST applications. See [ADR 0004](../adr/0004-native-email-password-auth-over-oauth.md) and [ADR 0005](../adr/0005-jwt-access-with-rotating-refresh-cookies.md).

## Token model

| Token         | Where it lives                      | TTL (default)        | Signing secret         |
| ------------- | ----------------------------------- | -------------------- | ---------------------- |
| Access token  | Frontend memory (never persisted)   | 15 min               | `JWT_ACCESS_SECRET`    |
| Refresh token | HttpOnly cookie `wordsmith_refresh` scoped to `/api/auth` | 7 days | `JWT_REFRESH_SECRET`   |
| Refresh hash  | `RefreshToken` row, `tokenHash` column | matches cookie     | n/a (sha-256 of token) |

`AccessTokenClaims = { sub: userId, email, emailVerified }`. Middleware [`requireAuth`](../../packages/backend/src/middleware/auth.ts) verifies the bearer JWT; [`requireVerified`](../../packages/backend/src/middleware/auth.ts) additionally rejects unverified users with `403`. Most routers compose both: `router.use(requireAuth, requireVerified)`.

## Register and verify

```mermaid
sequenceDiagram
  actor User
  participant SPA
  participant API
  participant DB
  participant SMTP
  User->>SPA: Submit register form
  SPA->>API: POST /auth/register
  API->>DB: INSERT User (bcrypt hash, emailVerifiedAt=null)
  API->>DB: INSERT EmailVerificationToken (hash, 24h TTL)
  API->>SMTP: Send verification email with raw token
  API-->>SPA: 202 { id, email, message }
  Note over User,SMTP: User clicks link in email
  User->>SPA: GET /account/verify?token=...
  SPA->>API: POST /auth/verify-email { token }
  API->>DB: Mark token used, set emailVerifiedAt
  API-->>SPA: 200 { ok: true }
```

If `AUTO_VERIFY_EMAIL=true`, the verification email step is skipped and `emailVerifiedAt` is set immediately. **Local dev only.**

## Login

```mermaid
sequenceDiagram
  actor User
  participant SPA
  participant API
  participant DB
  User->>SPA: Submit login form
  SPA->>API: POST /auth/login { email, password }
  API->>DB: SELECT User by email
  API->>API: bcrypt.compare(password, passwordHash)
  alt valid
    API->>DB: INSERT RefreshToken (hash, expiresAt, ip, userAgent)
    API-->>SPA: 200 { accessToken, user }, Set-Cookie wordsmith_refresh
    SPA->>SPA: Hold accessToken in memory
  else invalid
    API-->>SPA: 401 UNAUTHORIZED
    API->>API: increment in-memory failure counter (8/15min lockout)
  end
```

After 8 failed logins within 15 minutes for the same email, the email is locked for ~15 minutes. The counter lives in process memory; the per-IP+email rate limit (`RATE_LIMIT_AUTH_MAX`) provides the cross-process guard.

## Refresh and rotation

The SPA's [`apiClient.ts`](../../packages/frontend/src/services/apiClient.ts) catches a `401` on any request, calls `/auth/refresh` exactly once (via a deduped promise), and retries the original request if a new access token came back. If refresh fails the client emits a session-change event so the UI can route to the login page.

```mermaid
sequenceDiagram
  participant SPA
  participant API
  participant DB
  SPA->>API: Any /api/* with stale Authorization
  API-->>SPA: 401 UNAUTHORIZED
  SPA->>API: POST /auth/refresh (cookie carries old refresh JWT)
  API->>API: Verify JWT with JWT_REFRESH_SECRET
  API->>DB: Lock user row; look up RefreshToken by hash(jwt)
  API->>DB: Mark old row revokedAt=now, replacedById=<new id>
  API->>DB: INSERT new RefreshToken row
  API-->>SPA: 200 { accessToken, user }, Set-Cookie new refresh
  SPA->>API: Retry original request with new accessToken
```

### Interrupted-response recovery

Navigation can interrupt a refresh after the database commits but before the
browser receives `Set-Cookie`. For **less than 10 seconds from the original
rotation**, a retry with that predecessor can recover its exact, immediate
replacement. The replacement must still be active, unexpired, and owned by the
same user. A retry never creates another token, extends the window, or extends
the replacement's expiry. A successor that has already rotated is not followed.

Rotation and recovery run in a transaction under a database user-row lock, so
concurrent requests, including requests handled by different backend processes,
cannot create competing successors. Logout uses the same lock; password reset's
transactional user update also serializes with rotation before revoking tokens.
Explicit logout and password reset therefore prevent recovery.

New refresh JWTs have a versioned, canonical signing format. Their exact ID,
issuance time and expiry are stored in the existing refresh row, allowing the
server to reconstruct a replacement without storing its plaintext. Reconstruction
must match the stored hash before a cookie is issued. Existing active tokens can
rotate into this format without a schema migration or forced logout.

This is a deliberate security trade-off: a stolen predecessor can also be retried
inside the short recovery window. After that window, or if the successor is
revoked, expired, or already rotated, reuse fails with `401`. Access tokens remain
in memory only, and refresh tokens remain HttpOnly.

The cookie is scoped to `/api/auth` so it is never sent on other routes. `SameSite=Lax` permits top-level navigations to `/account/verify` and `/account/reset` to still see it. `Secure` is controlled by `COOKIE_SECURE` and **must** be `true` behind HTTPS.

## Logout

```mermaid
sequenceDiagram
  participant SPA
  participant API
  participant DB
  SPA->>API: POST /auth/logout (cookie present)
  API->>DB: UPDATE RefreshToken SET revokedAt=now WHERE tokenHash=...
  API-->>SPA: 200, Clear-Cookie wordsmith_refresh
  SPA->>SPA: Drop in-memory accessToken, emit session-null event
```

Logout always returns 200, even with no cookie. Access tokens are not blacklisted — they simply expire within 15 minutes.

## Password reset

`POST /auth/forgot-password` always responds 202 to avoid account enumeration. If the address is registered, a single-use `PasswordResetToken` (1-hour TTL) is created and emailed. `POST /auth/reset-password` consumes the token, rotates the bcrypt hash, and **revokes every active refresh-token row** for the user. The user is signed out everywhere.

## Why these choices

- **In-memory access token.** Never written to `localStorage` or any cookie a script can read. An XSS that runs in the SPA still cannot exfiltrate the cookie (HttpOnly) and can only steal the in-memory token for the remainder of its 15-minute lifetime.
- **Rotating refresh.** Limits reuse to the explicit 10-second recovery window. Outside that window, reuse of a stolen or already-consumed token fails. (Token-binding to IP is not enforced; the rate limit and lockout cover online brute force.)
- **Path-scoped cookie.** `/api/auth` is the only place the cookie is ever needed; restricting the path limits its blast radius and CSRF surface. The auth endpoints that mutate state (`login`, `refresh`, `logout`, `reset-password`) require either the cookie or a fresh request body.
- **Email verification gate.** `requireVerified` makes the gate explicit at the router layer; the frontend cannot accidentally call domain endpoints with an unverified token.

## Failure modes and limits

- Repeated login failure: per (IP, email) rate limit (`RATE_LIMIT_AUTH_MAX`, default 100/15min) + per-email in-memory lockout (8/15min → 15-min lock).
- Forgot-password / resend-verification: per (IP, email) hard cap of 5/hour, on top of the auth rate limit.
- Refresh-token theft: reuse is rejected outside the bounded recovery window; immediate replay during the window is an accepted trade-off.
- Lost device: `POST /auth/reset-password` invalidates every active session.

## See also

- [API — Auth](../reference/api/auth.md) — every endpoint with status codes.
- [Configuration reference — Authentication](../reference/configuration.md#authentication).
- [Runbook: JWT secret rotation](../runbooks/jwt-secret-rotation.md).
- [Runbook: auth lockout incident](../runbooks/incident-auth-lockout.md).
- [Threat model](threat-model.md).
- [ADR 0004](../adr/0004-native-email-password-auth-over-oauth.md), [ADR 0005](../adr/0005-jwt-access-with-rotating-refresh-cookies.md).
