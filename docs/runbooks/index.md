---
title: Runbooks index
summary: Operational procedures for backups, restores, secret rotation, deploys, and common incidents.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Runbooks index

Short, procedure-shaped pages for things you do when operating WordSmith. Each runbook lists prerequisites, the exact commands, what to verify after, and how to roll back when possible.

For broader operational context, see [Maintenance.md](../../Maintenance.md) at the repo root.

## Routine

| Runbook                                                          | Frequency               | Severity |
| ---------------------------------------------------------------- | ----------------------- | -------- |
| [Database backup](database-backup.md)                            | Daily (automated)       | Low      |
| [Database migrate](database-migrate.md)                          | Per release             | Medium   |
| [Production deploy](production-deploy.md)                        | Per release             | Medium   |
| [JWT secret rotation](jwt-secret-rotation.md)                    | Quarterly + on suspicion | High     |
| [Configure SMTP / troubleshoot mail](smtp-troubleshooting.md)    | On setup / failure      | Medium   |

## On demand

| Runbook                                                          | When to reach for it                  | Severity |
| ---------------------------------------------------------------- | ------------------------------------- | -------- |
| [Database restore](database-restore.md)                          | After data loss or corruption          | High     |
| [Portrait storage recovery](portrait-storage-recovery.md)        | Volume mount lost / permissions broken | Medium   |
| [List or wipe users](list-or-wipe-users.md)                      | Local dev resets, abuse triage         | Local: low / Prod: critical |

## Incident response

| Runbook                                                          | Trigger                                  | Severity |
| ---------------------------------------------------------------- | ---------------------------------------- | -------- |
| [Auth lockout / "I can't log in"](incident-auth-lockout.md)      | User reports access denied               | Medium   |

## Filing a new runbook

Runbooks are short on purpose. Use this skeleton:

```markdown
---
title: <Imperative verb + noun>
summary: <One sentence; lead with the verb.>
mode: reference
status: stable
last_updated: YYYY-MM-DD
owners: [team]
---

# <Title>

## When to run

## Prerequisites

## Steps

## Verify

## Rollback (if applicable)

## See also
```

Avoid prose. Lead with commands. State what success looks like in observable terms (a number, a log line, a `curl` response).
