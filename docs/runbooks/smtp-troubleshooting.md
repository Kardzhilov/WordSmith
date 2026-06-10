---
title: Troubleshoot SMTP and email delivery
summary: Diagnose missing verification or password-reset emails in dev and production.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Troubleshoot SMTP and email delivery

## When to run

- A user reports the verification or password-reset email never arrived.
- Switching from Mailpit to a real SMTP relay and verifying it works.
- After changing `SMTP_*` env vars.

## Local dev (Mailpit)

The dev profile of docker compose includes Mailpit:

- SMTP listens on `1025` (default).
- Web UI at <http://localhost:8025>.
- No auth, no TLS.

```bash
docker compose --profile dev up -d mailpit
```

### Verify dev mail works

1. Register a fresh account on the SPA.
2. Open <http://localhost:8025> — the verification email should appear in the inbox within a second.

If it doesn't:

- Check the backend logs for `Failed to send email` or `connection refused`.
- Confirm `SMTP_HOST=localhost SMTP_PORT=1025` in `packages/backend/.env`.
- Confirm the Mailpit container is `Up` in `docker compose ps`.

### Manually approve a verification

For local dev only — set the user's verified flag without consuming a token:

```bash
docker compose exec -T postgres psql -U wordsmith -d wordsmith -c \
  "UPDATE \"User\" SET \"emailVerifiedAt\" = NOW() WHERE email = 'alice@example.com';"
```

Or set `AUTO_VERIFY_EMAIL=true` in `packages/backend/.env` and restart the backend; new registrations will skip the verification step entirely.

## Production SMTP

The minimum required vars (from [configuration](../reference/configuration.md#smtp-transactional-email)):

```bash
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=postmaster@example.com
SMTP_PASS=<secret>
SMTP_SECURE=false       # true for implicit TLS on 465
SMTP_FROM=WordSmith <noreply@wordsmith.example.com>
```

### Verify production mail

```bash
# Force a new verification email for an existing unverified user
curl -X POST -H 'Content-Type: application/json' \
  -d '{"email":"alice@example.com"}' \
  https://api.wordsmith.example.com/api/auth/resend-verification
# 202
```

If the call returns `202` but the email never arrives, check:

| Check                                                       | What to expect                                          |
| ----------------------------------------------------------- | ------------------------------------------------------- |
| Backend logs                                                | A line indicating the send was attempted; no error stack |
| SMTP relay dashboard / logs                                 | The message was accepted and delivered                  |
| The receiving server's spam folder                          | Move-to-inbox; tells you it's a deliverability problem  |
| SPF, DKIM, DMARC records for `SMTP_FROM` domain             | All passing                                              |

### Common failure modes

| Symptom                                                  | Likely cause                                              |
| -------------------------------------------------------- | --------------------------------------------------------- |
| `EAUTH` in backend logs                                  | `SMTP_USER` / `SMTP_PASS` wrong, or relay requires app-specific password |
| `ECONNREFUSED`                                           | Port blocked (e.g. ISP blocks outbound 25), wrong port    |
| Mail accepted by relay but never delivered               | SPF / DKIM / DMARC failure, or sending IP is on a denylist |
| `Greeting never received`                                | TLS mismatch — try the other value of `SMTP_SECURE`       |
| Forgot-password requests succeed but no email            | The `forgot-password` rate limit (5/hour per IP+email) may be silently dropping retries. Wait or check `RATE_LIMITED` 429s in logs. |

### Last-resort manual reset

If a user cannot receive any email and you need to let them in:

```bash
# Pre-set their password to a known value (have them change it after login)
docker compose exec backend node -e \
  "const bcrypt=require('bcrypt'); bcrypt.hash('TempPass#${RANDOM}','12').then(console.log)"
# copy the hash, then:
docker compose exec -T postgres psql -U wordsmith -d wordsmith -c \
  "UPDATE \"User\" SET \"passwordHash\" = '<hash>', \"emailVerifiedAt\" = NOW()
   WHERE email = 'alice@example.com';"

# Revoke any existing sessions
docker compose exec -T postgres psql -U wordsmith -d wordsmith -c \
  "UPDATE \"RefreshToken\" SET \"revokedAt\" = NOW()
   WHERE \"userId\" = (SELECT id FROM \"User\" WHERE email = 'alice@example.com');"
```

Tell the user the temporary password out-of-band and ask them to change it immediately.

## See also

- [Configuration reference — SMTP](../reference/configuration.md#smtp-transactional-email).
- [Authentication](../explanation/authentication.md).
- [Incident: auth lockout](incident-auth-lockout.md).
- [Maintenance.md](../../Maintenance.md).
