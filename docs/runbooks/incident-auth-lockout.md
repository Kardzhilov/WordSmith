---
title: Incident — "I can't log in"
summary: Triage tree for a user who reports being unable to sign in, covering verification, lockouts, password loss, and token issues.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Incident — "I can't log in"

## When to run

A user reports they cannot sign in. The same triage applies whether the symptom is a 401, a redirect loop, a verification block, or a forgotten password.

## Gather facts first

Ask the user (or check logs for) the **exact** symptom:

1. Email they're trying to log in with.
2. What happens — error toast? Redirect? Loading forever?
3. When it last worked.
4. Whether they're using a previously-working device / browser.

Pull the user record:

```bash
docker compose exec -T postgres psql -U wordsmith -d wordsmith -c \
  "SELECT id, email, \"displayName\", (\"emailVerifiedAt\" IS NOT NULL) AS verified, \"createdAt\"
   FROM \"User\" WHERE email = '<address>';"
```

If no row → the user typed a wrong email or never registered. Direct them to register or correct the address.

## Triage tree

### Symptom: "Account temporarily locked due to repeated failed sign-in attempts"

The in-memory per-email lockout is active. Up to 15 minutes.

- **If the user is legitimate**: ask them to wait 15 minutes, or restart the backend container to clear the in-memory counter:

  ```bash
  docker compose restart backend
  ```

  Note: this also drops any other in-flight requests; only restart if it's the user-friendly choice.

- **If the lockouts are repeated brute force**: tighten `RATE_LIMIT_AUTH_MAX` and consider IP-level blocking upstream.

### Symptom: "Email verification required" (403 on domain endpoints)

The user logged in but their account is not verified.

```bash
# Has the verification email ever been sent? Check tokens.
docker compose exec -T postgres psql -U wordsmith -d wordsmith -c \
  "SELECT id, \"expiresAt\", \"usedAt\", \"createdAt\" FROM \"EmailVerificationToken\"
   WHERE \"userId\" = '<id>' ORDER BY \"createdAt\" DESC LIMIT 5;"
```

Action: re-trigger via `POST /api/auth/resend-verification` (rate-limited to 5/hour per IP+email). If mail delivery is broken, follow [smtp-troubleshooting](smtp-troubleshooting.md) and consider the manual-verify SQL there.

### Symptom: "Invalid credentials" but the user is sure of the password

- Did they reset the password recently? `resetPassword` revokes every refresh token and ends every active session.
- Confirm there is exactly one user row for that email (no whitespace, no different casing — the API lowercases before lookup, but visual confirmation helps).
- If the user truly forgot: have them use `POST /api/auth/forgot-password`. If that email also fails to arrive, follow [smtp-troubleshooting](smtp-troubleshooting.md) for the last-resort manual reset.

### Symptom: redirect loop between `/login` and `/`

The SPA is failing to bootstrap a session. Likely causes:

- `wordsmith_refresh` cookie missing — the user cleared cookies or visited from a different browser.
- `COOKIE_SECURE=true` but the site is being served over HTTP. Browsers drop the cookie. Fix the env or the protocol.
- Cookie domain mismatch (`COOKIE_DOMAIN`). Confirm the cookie was set for the host they're visiting.

Have the user open DevTools → Application → Cookies for `https://wordsmith.example.com` and look for `wordsmith_refresh`. Absent or `SameSite=None` mismatches usually point at one of the env settings above.

### Symptom: "Account locked because too many forgot-password attempts"

The forgot-password rate limit (5/hour per IP+email) was hit. Wait or restart the backend (loses other in-flight requests). The lockout key is `(IP, email)` — a different IP works.

### Symptom: nothing in the UI; backend logs show JWT verification errors

Likely the `JWT_REFRESH_SECRET` was changed without the user re-authenticating (see [JWT secret rotation](jwt-secret-rotation.md)). The fix is to ask the user to log in again — there is no in-place recovery for a refresh token signed by a retired secret.

## Verify resolution

Have the user attempt the failed action again. Check the most recent backend log lines for the user's id (`req.user.sub`) and a 2xx status.

```bash
docker compose logs --tail 200 backend | grep <user-id>
```

## See also

- [Authentication](../explanation/authentication.md).
- [SMTP troubleshooting](smtp-troubleshooting.md).
- [JWT secret rotation](jwt-secret-rotation.md).
- [List or wipe users](list-or-wipe-users.md).
