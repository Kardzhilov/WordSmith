---
title: Configure SMTP for transactional email
summary: Switch the backend from Mailpit to a real SMTP relay, send a test email, and verify the flow.
mode: how-to
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Configure SMTP for transactional email

## Before you start

- You have SMTP credentials from the relay (e.g. Mailgun, Postmark, Sendgrid, SES, or a self-hosted Postfix).
- The backend is reachable from the host that will run it (relays often whitelist source IPs).
- You know the `From:` address you want to use; you may need DNS access (SPF / DKIM / DMARC) for that domain.

## 1. Set the env

Edit `packages/backend/.env` (or the equivalent secret store):

```bash
SMTP_HOST=smtp.example.com
SMTP_PORT=587            # 465 if SMTP_SECURE=true
SMTP_USER=postmaster@example.com
SMTP_PASS=<long secret>
SMTP_SECURE=false        # true for implicit TLS on port 465
SMTP_FROM=WordSmith <noreply@wordsmith.example.com>
```

For the From-domain, set up these DNS records:

- **SPF** (`TXT @` with `v=spf1 include:<provider-include> -all`).
- **DKIM** (provider-specific selector record).
- **DMARC** (`TXT _dmarc` with `v=DMARC1; p=none; rua=mailto:postmaster@…`).

Without these, your verification emails will silently land in spam folders.

## 2. Disable `AUTO_VERIFY_EMAIL`

Confirm:

```bash
grep '^AUTO_VERIFY_EMAIL' packages/backend/.env
# AUTO_VERIFY_EMAIL=false
```

Auto-verify bypasses email entirely. Useful for local dev, harmful in any other environment.

## 3. Restart the backend

```bash
docker compose restart backend
# or, if running locally
npm -w @wordsmith/backend run dev
```

Watch the startup log for any nodemailer config errors.

## 4. Send a test email

The cheapest test is to register a new account and check the inbox:

```bash
EMAIL="test+$(date +%s)@you.example.com"
curl -X POST -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"at-least-ten-chars\",\"displayName\":\"Test\"}" \
  https://api.wordsmith.example.com/api/auth/register
# 202
```

Open the inbox. The verification email should arrive within seconds. The same flow exercises the `forgot-password` and `resend-verification` paths.

## 5. Verify the link works

Click the verification link. The SPA opens `/account/verify?token=…` and calls `POST /api/auth/verify-email`. Expected: 200 → the user can now log in.

## 6. Troubleshooting

If the email never arrives or arrives but the link doesn't work, [runbook: SMTP troubleshooting](../runbooks/smtp-troubleshooting.md) walks through the diagnosis tree.

The most common surprises:

- **Provider blocks port 25.** Use 587 (submission) or 465 (implicit TLS, `SMTP_SECURE=true`).
- **`SMTP_FROM` domain doesn't pass SPF.** The relay accepts the message but downstream servers drop or spam-folder it.
- **The verification link's host is wrong.** Check `PUBLIC_BASE_URL` — that's what the email link uses.
- **Forgot-password rate limit (5/hour per IP+email)** silently drops retries during testing. Wait an hour or change the email.

## See also

- [Configuration reference — SMTP](../reference/configuration.md#smtp-transactional-email).
- [Runbook: SMTP troubleshooting](../runbooks/smtp-troubleshooting.md).
- [Authentication](../explanation/authentication.md).
- [Maintenance.md](../../Maintenance.md).
