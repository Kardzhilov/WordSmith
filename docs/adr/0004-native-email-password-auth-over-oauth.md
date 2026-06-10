---
title: 0004 — Native email/password auth over third-party OAuth
status: accepted
date: 2026-06-10
deciders: [wordsmith-maintainers]
---

# 0004 — Native email/password auth over third-party OAuth

## Context

WordSmith is a single-tenant hobby application. Two authentication models were considered:

1. **Third-party OAuth / OIDC** (Sign in with Google, Apple, GitHub, …). Cheapest registration UX; account recovery is the IdP's problem.
2. **Native email + password.** Owned end-to-end. No third-party dependency, no per-user provider metadata.

Constraints that pushed the decision:

- Players are often invited via out-of-band channels (Discord, table chats) and do not want to bind an existing social account to a small game-tool.
- The app must work offline-ish after first sign-in (PWA), which is easier when the session is self-contained.
- One contributor maintains the deployment; a third-party-redirect dependency adds an operational surface (rotating OAuth client secrets, dashboard tickets, callback domain configuration) we'd rather not own.
- The site does **not** need cross-app SSO.

The downsides of native auth (managing password complexity, reset flows, bcrypt parameters, lockout) are tractable and well-understood.

## Decision

**We will implement native email + password authentication.** Specifics:

- Passwords are hashed with `bcrypt` v6 at the library default cost factor.
- Minimum password length is 10 characters (enforced by Zod at the API boundary).
- Email verification is required for all domain endpoints (`requireVerified` middleware).
- Verification and password-reset tokens are single-use, hashed in the DB (sha-256), expire after 24 h and 1 h respectively.
- In-memory per-email lockout: 8 failed logins in 15 minutes → 15-minute lock.
- Rate limits live on top: `RATE_LIMIT_AUTH_MAX` per (IP, email) and a hard 5/hour cap on forgot-password and resend-verification.

We do **not** rule out adding third-party OAuth in the future, but it would supplement, not replace, native auth.

## Consequences

**Positive**

- Zero external auth dependency.
- Account recovery flow is entirely under our control.
- Users without a social-media account can still sign up.

**Negative**

- We carry the responsibility for password hygiene messaging, lockouts, and reset flows.
- Email deliverability becomes a soft availability concern (Mailpit in dev mitigates this).

**Neutral**

- The auth surface is small enough (~10 endpoints) that the maintenance cost is bounded. See [authentication](../explanation/authentication.md).
- See also [ADR 0005](0005-jwt-access-with-rotating-refresh-cookies.md) for the session-token choice that follows from this decision.
