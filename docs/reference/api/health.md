---
title: API — Health
summary: Liveness and database-connectivity probe.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# API — Health

Single public endpoint used by container health checks, monitors, and the docker compose `healthcheck` stanza. Source: [packages/backend/src/routes/health.ts](../../../packages/backend/src/routes/health.ts).

## `GET /api/health`

No auth, no rate limit beyond the global cap. Runs a `SELECT 1` against Postgres to confirm DB connectivity.

**Response 200 OK**

```json
{ "status": "ok", "db": "ok" }
```

**Response 500 INTERNAL_ERROR**

Returned when the database query fails (downed Postgres, bad `DATABASE_URL`, etc.).

```json
{ "error": { "code": "INTERNAL_ERROR", "message": "Internal server error" } }
```

## Example

```bash
curl -s http://localhost:3000/api/health
# {"status":"ok","db":"ok"}
```

## See also

- [API reference](../api/index.md) — conventions shared across routers.
- [Runbook: production deploy](../../runbooks/production-deploy.md) — health check is part of post-deploy smoke tests.
