---
title: 0005 — JWT access tokens with rotating refresh cookies
status: accepted
date: 2026-06-10
deciders: [wordsmith-maintainers]
---

# 0005 — JWT access tokens with rotating refresh cookies

## Context

Given native auth ([ADR 0004](0004-native-email-password-auth-over-oauth.md)), the session model needed to balance:

- **XSS exposure** of any token the browser can read.
- **CSRF exposure** of any cookie the browser sends ambiently.
- **Stateless verification** so most endpoints can authenticate without a DB hit.
- **Revocation** so password resets and explicit logouts terminate sessions.

Pure "session id in cookie" requires a DB hit on every authenticated request. Pure "JWT in localStorage" is straightforwardly stealable by XSS. The split model — short access token + long refresh — is the established compromise for SPA + REST.

## Decision

**We will issue two tokens per session:**

- **Access token** — HS256 JWT, default TTL 15 minutes. Claims: `{ sub: userId, email, emailVerified }`. Signed with `JWT_ACCESS_SECRET`. Held in **frontend memory only**; never persisted to `localStorage`, `sessionStorage`, or a cookie. Sent on every authenticated request as `Authorization: Bearer <token>`.
- **Refresh token** — HS256 JWT, default TTL 7 days. Signed with `JWT_REFRESH_SECRET` (must be ≥ 32 chars and different from the access secret). Delivered as an HttpOnly, `SameSite=Lax` cookie named `wordsmith_refresh`, scoped to `/api/auth`. The sha-256 hash of the token is stored server-side in `RefreshToken`.

**Refresh rotates on every use.** `POST /api/auth/refresh` verifies the JWT, looks the row up by hash, marks the old row revoked with `replacedById`, and inserts a new row. Re-use of an already-rotated refresh token returns `401` and effectively logs the legitimate user out — surfacing the theft.

**Password reset and account delete revoke all refresh rows** for the user.

The frontend's `apiClient.ts` catches `401`, calls `/auth/refresh` exactly once via a deduped promise, and retries the original request. If refresh fails it drops the in-memory access token and emits a session-change event so the UI can route to login.

## Consequences

**Positive**

- Most endpoints verify a JWT and do not touch the DB.
- XSS cannot read the refresh cookie (HttpOnly) and cannot keep the access token alive beyond 15 minutes.
- Refresh rotation gives free theft detection: the legitimate user gets logged out the next time they hit a 401.
- Logout and password reset are fully effective — no stale refresh tokens survive.

**Negative**

- Two secrets to rotate (see [runbook](../runbooks/jwt-secret-rotation.md)).
- Refresh rotation prevents "refresh-token-as-API-key" workflows; callers must implement the retry.
- A clock skew of more than the TTL between client and server can wedge refresh.

**Neutral**

- The cookie is path-scoped to `/api/auth`. This means non-auth endpoints never see it — slightly stricter than the typical pattern, but the matching frontend code never needed it elsewhere.
- See [authentication](../explanation/authentication.md) for full sequence diagrams.
