---
title: GM tools
summary: The Game-Master surface — People dashboard, party-member views, NPC management, and the Initiative Tracker.
mode: explanation
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# GM tools

The Game-Master side of WordSmith is reached at `/game-master` in the SPA. It exists for two audiences: the user who created a party (the *owning* GM) and a user who is attached as a GM observer to someone else's party (a *visiting* GM). This page explains the surfaces and where each backs onto Postgres.

## The People tab

`GET /api/gm/people` returns a per-user document with two arrays:

- **`npcs`** — non-player characters authored by the GM. Free-form JSON; the UI imposes structure for portraits, stat blocks, and relationship notes.
- **`parties`** — saved per-GM party metadata used by the dashboard.

Writes are full-document `PUT`s — the API does no per-field merging. This is intentional: NPC data is editorial, often-edited, and small enough that a whole-document write keeps the implementation trivial. The downside is that two browser tabs editing the same document will lose one of the changes; the UI mitigates by debouncing saves and refusing to overwrite when the round-trip detects a newer `updatedAt`.

## Party-member dashboard

`GET /api/gm/people/party-members` is the GM dashboard's main read. It returns every party visible to the caller (creator, member, or observer) with each member's character stats embedded and a `pendingReviewCount` per character. The dashboard renders one card per party and one row per member, badge-counting the reviews that need attention.

Two follow-up endpoints exist for drill-in:

- `GET /api/gm/people/character-stats/:characterId` — combat scalars only.
- `GET /api/gm/people/character-profile/:characterId` — fuller view including inventory, learned skills, special abilities, and modifiers.

Both refuse to return data unless the caller and the target character share a party (creator / member / observer).

## Character review

The review side of `/api/gm/people` powers the **Review Inbox**. The GM sees one row per `CharacterReviewRequest`:

- A snapshot of the submitted item (`itemSnapshot`).
- Optional `playerNote`.
- The two action buttons: **Approve** and **Request changes**.

"Request changes" requires a `gmNote` (1–2000 chars) that the player sees on their next save. See [character review workflow](character-review-workflow.md) for the lifecycle and the diff semantics on the player side.

## NPC and monster authoring

NPCs live in the per-user `GmPeopleData.data.npcs` array; **custom monsters** live in the dedicated `CustomMonster` table reached at `/api/monsters/custom`. The split is deliberate:

- An NPC is *prose with stats* — relationship, motivation, location, optional portrait. Not used in combat.
- A custom monster is *stats with prose* — combat-ready, importable into the Initiative Tracker, has a rank.

Custom monsters can be exported and imported as JSON via the bulk endpoints. See [API — Monsters](../reference/api/monsters.md).

## Initiative Tracker

The Initiative Tracker is the combat UI under [`packages/frontend/src/components/GameMasterComponents/InitiativeTracker/`](../../packages/frontend/src/components/GameMasterComponents/InitiativeTracker/). It owns the in-memory representation of a `CombatSession` and persists it to `POST /api/combat` on every change. There is at most one session per user; starting a fresh encounter overwrites the previous one.

The tracker lets the GM:

- Add party members (live characters or `LinkedCharacter` snapshots), monsters (bestiary or custom), and NPCs.
- Reorder initiative by drag-and-drop.
- Step the current participant forward, ticking the round when the index wraps.
- Edit HP / stamina inline.
- Apply standard actions (Defend, Rest), attacks, and special abilities — each updates stamina and HP from the rules in [combat system](combat-system.md).

The tracker does **not** automate hit rolls — the GM rolls dice and types the result. Automation lives in the [combat simulator](combat-simulator.md), where it's run offline.

## Notes and campaigns — the split storage caveat

Campaign metadata has two homes:

- `/api/campaigns` (backend) — `Campaign` rows attached to a party.
- Browser local storage — via [`campaignUtils.ts`](../../packages/frontend/src/logic/utils/campaignUtils.ts) and [`NotesSubPage.tsx`](../../packages/frontend/src/components/GameMasterComponents/NotesSubPage.tsx).

The backend split is documented under [architecture — known inconsistencies](architecture.md#known-inconsistencies). Until the migration is finished, treat anything written through the Notes UI as a single-device artifact.

## Visibility recap

| Endpoint                                | Who can read                                                  |
| --------------------------------------- | ------------------------------------------------------------- |
| `GET /api/gm/people`                    | Caller only                                                   |
| `GET /api/gm/people/party-members`      | Every party where caller is creator / member / GM observer    |
| `GET /api/gm/people/character-stats/:id` | Same party-shared rule as above                              |
| `GET /api/gm/people/character-profile/:id` | Same                                                       |
| `GET /api/gm/people/character-review/:id`  | Same                                                       |

## See also

- [API — GM people](../reference/api/gm-people.md).
- [API — Combat](../reference/api/combat.md).
- [Party system](party-system.md) — visibility rules originate here.
- [Combat system](combat-system.md).
- [Character review workflow](character-review-workflow.md).
