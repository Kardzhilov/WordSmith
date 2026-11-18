---
title: Auth API
summary: Endpoints under /api/auth for register, verify, login, refresh, logout, password reset, and account self-service.
mode: reference
status: stable
last_updated: 2026-11-18
owners: [wordsmith-maintainers]
---

# Auth API

Defined in [packages/backend/src/routes/auth.ts](../../../packages/backend/src/routes/auth.ts) and [authService.ts](../../../packages/backend/src/services/authService.ts). Mounted at `/api/auth`. The router-level limiter (`RATE_LIMIT_AUTH_MAX`, default 100/15 min per IP+email) covers every endpoint here.

## `POST /api/auth/register` — public

Create a new account. Returns 202 even when the email is taken on subsequent retries within the rate window (see conflict note below).

**Body**

```json
{
  "email": "alice@example.com",
  "password": "<≥10 chars, ≤200>",
  "displayName": "Alice"
}
```

**Responses**

- `202 Accepted`: `{ "id": "<uuid>", "email": "alice@example.com", "message": "Account created. Check your email to verify." }`
- `400 VALIDATION_ERROR`: bad body shape.
- `409 CONFLICT`: an account already exists with that email.

When `AUTO_VERIFY_EMAIL=false` (default), a verification email is sent via Mailpit/SMTP. When `true`, the account is marked verified immediately and no email is sent.

## `POST /api/auth/verify-email` — public

Consume a verification token.

**Body**: `{ "token": "<opaque>" }`

**Responses**

- `200 OK`: `{ "ok": true }`. Side effect: `User.emailVerifiedAt` is set, the token row is marked `usedAt`.
- `400 BAD_REQUEST`: token is invalid, used, or expired (24-hour TTL).

## `POST /api/auth/resend-verification` — public

Re-issue a verification email.

**Body**: `{ "email": "<address>" }`

**Responses**: `202 Accepted` with `{ "ok": true }` regardless of whether the address exists or is already verified — by design, to avoid account enumeration. Limited to 5 per (IP, email) per hour.

## `POST /api/auth/login` — public

**Body**

```json
{ "email": "alice@example.com", "password": "<plaintext>" }
```

**Responses**

- `200 OK`: `SessionResponse` (`{ accessToken, user }`). Sets `wordsmith_refresh` cookie.
- `401 UNAUTHORIZED`: bad credentials, or account temporarily locked after 8 failed attempts in 15 minutes (lockout lasts 15 minutes; message includes remaining time).

## `POST /api/auth/refresh` — public (cookie-only)

Rotates the refresh token and returns a new access token. Reads only the `wordsmith_refresh` cookie.

**Responses**

- `200 OK`: `SessionResponse`. Sets a new `wordsmith_refresh` cookie.
- `401 UNAUTHORIZED`: cookie missing, expired, explicitly revoked, or already-rotated outside the recovery conditions below.

For **less than 10 seconds after rotation**, retrying the predecessor cookie
reissues the **same immediate replacement cookie**, provided that replacement is
still active, unexpired, and belongs to the same user. This recovers a session
when navigation or a network interruption loses the first response. Retries do
not extend the window or cookie expiry and do not create additional replacements.
Recovery fails if the replacement has itself rotated or been revoked.

## `POST /api/auth/logout` — public (cookie-only)

Revokes the current refresh-token row and clears the cookie. If a recoverable
predecessor cookie is supplied, its reachable replacements are also revoked,
preventing a lost refresh response from restoring a logged-out session.

**Responses**: `200 OK` `{ "ok": true }`. Always succeeds, even with no cookie.

## `POST /api/auth/forgot-password` — public

**Body**: `{ "email": "<address>" }`

**Responses**: `202 Accepted` `{ "ok": true }` regardless of whether the address exists. Limited to 5 per (IP, email) per hour.

## `POST /api/auth/reset-password` — public

**Body**: `{ "token": "<opaque>", "password": "<≥10 chars>" }`

**Responses**

- `200 OK`: `{ "ok": true }`. Side effects: password hash is rotated, all of the user's `RefreshToken` rows are revoked.
- `400 BAD_REQUEST`: token invalid, used, or expired (1-hour TTL).

## `POST /api/auth/set-password` — auth required

Change the password while signed in.

**Body**: `{ "password": "<≥10 chars>" }`

**Responses**: `200 OK` `{ "ok": true }`. Existing refresh tokens are **not** revoked by this call.

## `GET /api/auth/me` — auth required

**Responses**: `200 OK` with `AuthUser` (`{ id, email, displayName, emailVerified }`).

## `DELETE /api/auth/me` — auth required

Permanently deletes the user and all cascade-deletable data.

**Responses**: `200 OK` `{ "ok": true }`. Clears the refresh cookie.

> [!WARNING]
> This deletes characters, parties created by the user, custom monsters, preferences, and combat sessions in a single transaction. There is no soft-delete or recovery path.

## `GET /api/auth/me/export` — auth required

Streams a JSON snapshot of the user's account suitable for offline backup.

**Responses**: `200 OK` `application/json` with `Content-Disposition: attachment; filename="wordsmith-account-YYYY-MM-DD.json"` and a body of:

```json
{
  "version": 1,
  "exportedAt": "<iso>",
  "user": { /* User excluding passwordHash */ },
  "preferences": { /* UserPreferences | null */ },
  "characters": [ /* Character[] */ ],
  "parties":   [ /* Party[] with members, quests, loot, campaigns */ ],
  "customMonsters": [ /* CustomMonster[] */ ],
  "gmPeopleData": { /* GmPeopleData | null */ }
}
```

## See also

- [Authentication explanation](../../explanation/authentication.md) — sequence diagrams.
- [Configuration reference](../configuration.md) — JWT TTLs and rate limits.
- [Shared types](../shared-types.md) — `SessionResponse`, `AuthUser`.
