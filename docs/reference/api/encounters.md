---
title: API — GM Encounters
summary: GM-owned, multi-party, N-team encounter templates served from /api/gm/encounters, plus the legacy per-party saved-encounters alias.
mode: reference
status: stable
last_updated: 2026-06-19
owners: [wordsmith-maintainers]
---

# API — GM Encounters

All routes under `/api/gm/encounters` require `requireAuth` + `requireVerified`. Source: [packages/backend/src/routes/gm-encounters.ts](../../../packages/backend/src/routes/gm-encounters.ts). Background: [ADR 0015](../../adr/0015-gm-owned-multi-party-encounters.md).

A **GM encounter** is owned by the creating user (`gmUserId`) and may reference characters from **multiple** parties plus monsters, each assigned to one of **N teams**. There is no GM role gate — any authenticated, verified user manages their own encounters. The Prisma model is named `SavedEncounter`; the API representation is `GmEncounter` (`partyId` is always `null` for encounters created here).

## Team & participant model

```jsonc
{
  "name": "Crossroads Ambush",
  "description": "Optional",
  "teams": [
    { "id": "team-a", "label": "Team A" },
    { "id": "enemies", "label": "Enemies", "isHostileToAll": true }
  ],
  "participantTemplates": [
    { "kind": "staticMonster", "rank": "F", "name": "Goblin", "quantity": 3, "team": "enemies", "sourceFile": "goblin.json" },
    { "kind": "partyCharacter", "characterId": "<uuid>", "nameSnapshot": "Ari", "partyId": "<uuid>", "team": "team-a" }
  ],
  "difficultySnapshot": { "version": 1, "label": "Manageable", "totalThreat": 42, "partySize": 1 }
}
```

`teams` (min 1, unique ids) declares the factions. Hostility is **free-for-all**: any two distinct teams are mutually hostile; `enemies` / `isHostileToAll` are labels only (see [ADR 0015](../../adr/0015-gm-owned-multi-party-encounters.md)). The id `draw` is **reserved** (it is the simulator's no-winner sentinel) and rejected.

Each template requires a `team` that is one of the declared `teams[].id`:

| `kind` | Required fields | Notes |
| ------ | --------------- | ----- |
| `staticMonster` | `rank`, `name`, `quantity`, `team` | Optional `sourceFile`; frontend resolves static bestiary data. |
| `customMonster` | `customMonsterId`, `rank`, `name`, `quantity`, `team` | `customMonsterId` must belong to the caller. Optional `snapshot`. |
| `partyCharacter` | `characterId`, `nameSnapshot`, `partyId`, `team` | `characterId` must be a member of **its own** `partyId`. |

## Authorization

- All reads and writes are scoped to the caller's `gmUserId`. Another user's encounter is `404`, never visible.
- For **each** distinct `partyId` referenced by a `partyCharacter` template, the caller must be the party creator, an admin/gm member, or a registered GM observer (`assertEncounterManager`) — otherwise **403**.
- Each `partyCharacter.characterId` must be a member of its declared `partyId` — otherwise **400**.
- An encounter referencing no party (monsters only) requires ownership only.

## Endpoints

### `GET /api/gm/encounters`

Lists the caller's GM encounters, newest-first. Legacy (party-scoped) rows are adapted on read into `players` + `enemies` teams; their player roster is included **only** if the caller still manages that party.

### `GET /api/gm/encounters/:encounterId`

Returns a single caller-owned `GmEncounter`. **404** if not owned by the caller.

### `POST /api/gm/encounters`

Creates a GM-owned encounter (`partyId` is stored as `null`). **201** returns the `GmEncounter`. Validation: unique team ids, every `template.team ∈ teams[].id`, no reserved `draw` id, plus the authorization rules above.

### `PUT /api/gm/encounters/:encounterId`

Partial update of a caller-owned encounter. When `teams` or `participantTemplates` change, the effective set is re-validated so stored templates can never reference an undeclared team (**400** on desync). **404** if not owned by the caller.

### `DELETE /api/gm/encounters/:encounterId`

Deletes the caller-owned encounter. **204**.

## Deprecated alias

The previous per-party route — `GET|POST|PUT|DELETE /api/parties/:id/saved-encounters` ([api/parties.md](parties.md#saved-encounters)) — still works for one release and now returns a `Deprecation: true` header with a `Link: </api/gm/encounters>; rel="successor-version"`. New clients should use `/api/gm/encounters`. Encounters created via the alias are stored as legacy rows (no `teams`, party-scoped) and are upgraded on read by the adapter described above.
