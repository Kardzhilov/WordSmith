---
title: API reference
summary: Conventions shared by every WordSmith REST endpoint — base URL, auth header, refresh cookie, error envelope, rate limits, and the index of routers.
mode: reference
status: stable
last_updated: 2026-06-19
owners: [wordsmith-maintainers]
---

# API reference

WordSmith exposes a single REST API at `/api/*` mounted from [packages/backend/src/app.ts](../../packages/backend/src/app.ts). This page documents conventions every endpoint follows. Per-router pages list endpoints in detail.

## Base URL

| Environment | Base URL                              |
| ----------- | ------------------------------------- |
| Local dev   | `http://localhost:3000/api`           |
| SPA (proxied) | `/api` (Vite proxies in dev; same-origin in prod) |

The frontend wrapper [`apiClient.ts`](../../packages/frontend/src/services/apiClient.ts) sets `credentials: 'include'` on every request so refresh cookies travel.

## Authentication

Most endpoints require both an authenticated user **and** a verified email — those route files call `router.use(requireAuth, requireVerified)` before declaring routes ([example](../../packages/backend/src/middleware/auth.ts)).

```http
Authorization: Bearer <accessToken>
```

The access token is an HS256 JWT with claims `{ sub, email, emailVerified }`, default TTL 15 min. Get one by calling `POST /auth/login` or `POST /auth/refresh`.

The refresh cookie:

```http
Set-Cookie: wordsmith_refresh=<jwt>; HttpOnly; SameSite=Lax; Path=/api/auth; Expires=…
```

It is scoped to `/api/auth` and never sent on other requests. Each call to `/auth/refresh` rotates the cookie: the old `RefreshToken` row is revoked and a new one is issued.

| Status         | Meaning                                                                  |
| -------------- | ------------------------------------------------------------------------ |
| 401 Unauthorized | Missing or invalid bearer token. Frontend retries once via `/auth/refresh`. |
| 403 Forbidden  | Authenticated but `emailVerified` is false (or the action is owner-only).  |

## Public endpoints

These do **not** require `Authorization`:

- `GET /api/health`
- `POST /api/auth/register`
- `POST /api/auth/verify-email`
- `POST /api/auth/resend-verification`
- `POST /api/auth/login`
- `POST /api/auth/refresh` (uses the cookie)
- `POST /api/auth/logout` (uses the cookie)
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `GET /api/share/:token` (public read of `SharedStats`)

## Request and response bodies

- `Content-Type: application/json` for all non-multipart endpoints. JSON body limit is **2 MB** (set in `app.ts`).
- Multipart upload is used only by `POST /api/portraits/:id`, with field name `file` and a 10 MB hard cap.
- All request bodies are validated with [Zod](https://zod.dev). On failure the response is `400 VALIDATION_ERROR` with a `details` array.
- `Date` fields in responses are ISO 8601 strings.

## Error envelope

Every error response uses the same body shape (defined as `ApiErrorBody` in [`@wordsmith/shared`](../../packages/shared/src/apiContracts.ts)):

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [/* optional */]
  }
}
```

Common codes:

| HTTP | `code`              | Source                                                       |
| ---- | ------------------- | ------------------------------------------------------------ |
| 400  | `BAD_REQUEST`       | `BadRequestError` thrown by route handlers.                  |
| 400  | `VALIDATION_ERROR` | Zod parse failure.                                           |
| 401  | `UNAUTHORIZED`      | Missing or invalid bearer / refresh token.                   |
| 403  | `FORBIDDEN`         | Authenticated but lacks the required role / verification.    |
| 404  | `NOT_FOUND`         | Resource missing or not visible to this user.                |
| 409  | `CONFLICT`          | Optimistic-concurrency miss, duplicate email, etc.           |
| 410  | `SHARE_REVOKED`     | A linked share has been deleted upstream.                    |
| 429  | `RATE_LIMITED`      | `express-rate-limit` rejection.                              |
| 500  | `INTERNAL_ERROR`    | Unhandled error (logged by `pino`).                          |

The handler is in [errorHandler.ts](../../packages/backend/src/middleware/errorHandler.ts).

## Rate limiting

| Scope                                           | Window      | Default cap |
| ----------------------------------------------- | ----------- | ----------- |
| Global, per IP, all `/api/*`                    | 15 min      | 300         |
| Auth, per (IP, email), `/api/auth/*`            | 15 min      | 100         |
| `POST /api/auth/forgot-password`                | 1 hour      | 5 per (IP, email) |
| `POST /api/auth/resend-verification`            | 1 hour      | 5 per (IP, email) |

Limits are configurable via [`RATE_LIMIT_*` env vars](configuration.md#rate-limiting). Responses on rejection are `429 RATE_LIMITED` with an `error.message` describing the action.

## Ownership and visibility rules

Most "domain" endpoints (`/characters`, `/preferences`, `/combat`, `/monsters/custom`, `/portraits`, `/linked-characters`, `/gm/people`) scope every read and write to `req.user.sub`. There is no admin or cross-user access path.

Parties are the exception: visibility extends to GMs of the party (`createdById`), members (any of the user's characters in `PartyMember`), and registered GM observers (`PartyGmObserver`). See [api/parties.md](api/parties.md) for the exact rules.

## Routers

| Router              | Page                                          | Notes                                            |
| ------------------- | --------------------------------------------- | ------------------------------------------------ |
| `/api/health`       | [health.md](api/health.md)                    | Public.                                          |
| `/api/auth`         | [auth.md](api/auth.md)                        | Mostly public; `me` and friends require auth.    |
| `/api/characters`   | [characters.md](api/characters.md)            | Auth + verified.                                 |
| `/api/preferences`  | [preferences.md](api/preferences.md)          | Auth + verified.                                 |
| `/api/parties`      | [parties.md](api/parties.md)                  | Auth + verified. Party-scoped visibility, saved encounters. |
| `/api/combat`       | [combat.md](api/combat.md)                    | Auth + verified. Singleton per user.             |
| `/api/monsters`     | [monsters.md](api/monsters.md)                | Auth + verified. Custom-monster CRUD.            |
| `/api/share`        | [share.md](api/share.md)                      | `GET /:token` is public; rest require auth.      |
| `/api/linked-characters` | [linked-characters.md](api/linked-characters.md) | Auth + verified.                          |
| `/api/campaigns`    | [campaigns.md](api/campaigns.md)              | Auth + verified.                                 |
| `/api/portraits`    | [portraits.md](api/portraits.md)              | Auth + verified. Multipart upload.               |
| `/api/gm/people`    | [gm-people.md](api/gm-people.md)              | Auth + verified. Read access widens to party-mates. |
| `/api/gm/encounters` | [encounters.md](api/encounters.md)           | Auth + verified. GM-owned, multi-party, N-team encounters. |

## See also

- [Configuration reference](configuration.md) — env vars (TTLs, secrets, rate limits).
- [Shared API types](shared-types.md) — types from `@wordsmith/shared` shared with the frontend.
- [Authentication explanation](../explanation/authentication.md) — sequence diagrams for the auth surfaces.
