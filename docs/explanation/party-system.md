---
title: Party system
summary: How parties are created, who can do what, how members and GM observers differ, and the rank-progression cycle.
mode: explanation
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Party system

A **party** is a group of player characters under one organising user — by default, the Game Master. Parties hold quests, loot, optional GM observers, and link to one or more campaigns. This page explains the lifecycle so the API and UI behaviour is predictable.

For the endpoint surface, see [API — Parties](../reference/api/parties.md). For schemas, see [data model](../reference/data-model.md).

## Roles

Two membership models attach users to a party:

- **`PartyMember`** — a *character* (not a user) joins via `inviteCode`. The character carries a `role`: `standard`, `admin`, or `gm`.
- **`PartyGmObserver`** — a *user* (not a character) joins as a read-only GM via the same invite code on a different endpoint.

These do not collide: a user can be both a player (one of their characters is a member) and an observer (their account is registered as a GM observer).

| Capability                              | Creator | Member `admin`/`gm` | Member `standard` | GM observer |
| --------------------------------------- | :-----: | :----------------: | :---------------: | :---------: |
| Read party (incl. members, quests, loot) |   ✓    |        ✓           |        ✓          |     ✓       |
| Edit party fields / quests              |   ✓    |        ✓           |                   |     ✓       |
| Change member role                      |   ✓    |                    |                   |             |
| Kick member                             |   ✓    |        ✓           |                   |             |
| Delete party                            |   ✓    |                    |                   |             |
| Transfer ownership                      |   ✓    |                    |                   |             |
| Regenerate invite code                  |   ✓    |        ✓           |                   |             |
| Add / move loot                         |   ✓    |        ✓           |        ✓          |             |

The "creator" is the user whose id is on `Party.createdById`. Ownership can be transferred to another **member**'s user (the target must already have a character in the party). On transfer the new owner's character is promoted to `admin`.

## Invite codes

Each party has one `inviteCode`, a 32-byte random string mixed from a 75-character alphabet (uppercase + lowercase + digits + a handful of symbols). Joining is one of three endpoints:

- `POST /api/parties/join-by-code` — invite code in the body.
- `POST /api/parties/:id/join` — invite code in the body, party id in the URL.
- `POST /api/parties/join-as-gm` — invite code in the body, joins as a GM observer rather than as a character member.

When a member is kicked, the invite code is **automatically rotated** — kicked users with a copy of the old code cannot re-join. The owner / admin can also regenerate the code explicitly via `POST /:id/regenerate-invite`.

## Lifecycle

```mermaid
stateDiagram-v2
  [*] --> Created : POST /parties (creator + first character)
  Created --> Recruiting : POST /:id/join, /join-by-code
  Recruiting --> Running : characters present, quests created
  Running --> Recruiting : member leaves or is kicked
  Running --> RankUp : questsCompleted ≥ threshold
  RankUp --> Running : rank advances, rankProgress resets
  Running --> Transferred : POST /:id/transfer-ownership
  Transferred --> Running
  Running --> Deleted : DELETE /:id (creator only)
  Deleted --> [*]
```

## Rank progression

A party has a `rank` (default `F`) and a `rankProgress` integer. As the party completes quests and earns rank-relevant points, the UI calls into [`partyRankUp.ts`](../../packages/frontend/src/logic/partyRankUp.ts) which:

1. Inspects the current `rank`, `rankProgress`, and `questsCompleted`.
2. Decides whether the thresholds for the next rank have been met.
3. Returns the next rank and the leftover `rankProgress` to carry forward, if so.

The UI persists the result via `PUT /api/parties/:id`. Rank does not gate the API — it is read by the GM tooling and the combat simulator to scale generated encounters.

## Quests and loot

`Quest` rows belong to a single party. The status enum is `ACTIVE`, `COMPLETED`, `FAILED`, `ABANDONED` — only `COMPLETED` quests count toward `questsCompleted`. The `points` field feeds rank progression.

`PartyLoot` rows are items held by the party. `holderCharacterId` is optional: a held item belongs to one character; an unheld item sits in the party's shared pool. The UI uses this to render "who's carrying the lantern" without duplicating item state.

## GM observers

A GM observer is invited the same way as a member but registers under `PartyGmObserver`. They get read access to the party and to enriched character views via `/api/gm/people/party-members` and `/character-profile/:id`. They cannot edit members, but they **can** edit shared-party fields (campaigns, quests) — `assertCreatorOrAdmin` accepts observers.

This split keeps the "I'm GMing for a friend's party" use case clean: the host owns the party; the visiting GM gets read + collaboration without inheriting destructive power.

## See also

- [API — Parties](../reference/api/parties.md) — full endpoint surface.
- [API — GM people](../reference/api/gm-people.md) — `/party-members` enriches party reads for the GM dashboard.
- [GM tools explanation](gm-tools.md) — how observers and members map onto the GM UI.
- [Character system](character-system.md) — what characters bring to a party.
