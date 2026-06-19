---
title: API — Parties
summary: CRUD for parties, saved encounters, members, quests, loot, invite-code joining, GM observer flow, and ownership transfer.
mode: reference
status: stable
last_updated: 2026-06-19
owners: [wordsmith-maintainers]
---

# API — Parties

All routes under `/api/parties` require `requireAuth` + `requireVerified`. Source: [packages/backend/src/routes/parties.ts](../../../packages/backend/src/routes/parties.ts) and [packages/backend/src/routes/saved-encounters.ts](../../../packages/backend/src/routes/saved-encounters.ts).

## Visibility model

A party is visible to its **creator**, any user with a character in `PartyMember`, and any registered `PartyGmObserver`. Only the creator can rename, delete, transfer, or change member roles; admins and GM observers can edit quests, loot, and basic party fields via `assertCreatorOrAdmin`.

Saved encounters are scoped to both a visible party and the caller's GM user id. Party creators, party admins/GMs, and registered GM observers can create and manage their own saved encounter templates for that party. Listing returns only the caller's saved encounters for the party.

## Party CRUD

### `POST /api/parties`

```http
POST /api/parties
{
  "name": "The Frost Wardens",
  "description": "Optional",
  "rank": "F",
  "characterId": "<uuid>"
}
```

If `characterId` is supplied and is one of the caller's characters, it joins the new party with role `admin`. **201 Created** — full party with `members`, `gmObservers`, `quests`, `loot`.

### `GET /api/parties`

Lists every party visible to the caller (creator, member, or observer), newest-first.

### `GET /api/parties/:id`

Full party with members (incl. character), GM observers (incl. user), quests, loot, campaigns.

### `PUT /api/parties/:id`

Creator/admin only. Accepts `name`, `description`, `rank`, `credits`, `notes`, `questsCompleted`, `rankProgress`.

### `PATCH /api/parties/:id/credits`

Any member. Sets `credits` to a non-negative integer.

### `DELETE /api/parties/:id`

Creator only. Cascade-deletes members, quests, loot, campaigns, GM observers.

## Saved encounters

> **Deprecated.** These party-scoped routes are superseded by the GM-owned, multi-party [`/api/gm/encounters`](encounters.md) ([ADR 0015](../../adr/0015-gm-owned-multi-party-encounters.md)). They remain for one release and now return a `Deprecation: true` header plus a `Link: </api/gm/encounters>; rel="successor-version"`. New clients should use the GM encounters route. Rows written here are stored as legacy (no `teams`) records and are upgraded on read by the GM encounters adapter.

### `GET /api/parties/:id/saved-encounters`

Lists saved encounter templates for the caller and party, newest-first.

### `POST /api/parties/:id/saved-encounters`

Creator/admin/GM observer. Saves a reusable encounter template for the party.

```json
{
  "name": "Cave Ambush",
  "description": "Optional",
  "participantTemplates": [
    { "kind": "staticMonster", "rank": "F", "name": "Goblin", "quantity": 3, "sourceFile": "goblin.json" }
  ],
  "difficultySnapshot": {
    "version": 1,
    "label": "Manageable",
    "totalThreat": 42,
    "partySize": 4,
    "averagePartyLevel": 2.5
  }
}
```

Supported `participantTemplates` are:

| `kind` | Required fields | Notes |
| ------ | --------------- | ----- |
| `staticMonster` | `rank`, `name`, `quantity` | Optional `sourceFile`; frontend resolves static bestiary data. |
| `customMonster` | `customMonsterId`, `rank`, `name`, `quantity` | `customMonsterId` must belong to the caller. Optional `snapshot`. |
| `partyCharacter` | `characterId`, `nameSnapshot` | `characterId` must be a member of the same party. |

> The shared template types also accept optional `team` and (for `partyCharacter`) `partyId` fields. This legacy route ignores them; they are required only at the [`/api/gm/encounters`](encounters.md) write boundary.

### `PUT /api/parties/:id/saved-encounters/:encounterId`

Partial update for the caller-owned saved encounter. Accepts the same fields as create.

### `DELETE /api/parties/:id/saved-encounters/:encounterId`

Deletes the caller-owned saved encounter. **204**.

## Members and roles

### `POST /api/parties/join-by-code`

```json
{ "inviteCode": "...", "characterId": "<uuid>" }
```

Joins one of the caller's characters to the party with role `standard`. `201` returns the full party.

### `POST /api/parties/:id/join`

Same as above but the party id is in the URL.

### `POST /api/parties/:id/leave`

```json
{ "characterId": "<uuid>" }
```

Removes the character from the party. **204**.

### `PATCH /api/parties/:id/members/:characterId/role`

Creator only. `role` ∈ `standard | admin | gm`.

### `DELETE /api/parties/:id/members/:characterId`

Creator/admin. Cannot kick the party creator (transfer ownership first). Side-effect: a new `inviteCode` is generated and returned in the response.

### `POST /api/parties/:id/transfer-ownership`

Creator only. Body `{ "characterId": "<uuid>" }` — the target character must be a party member. Sets `createdById` to that character's user and promotes the member to `admin`.

## Invite codes

### `POST /api/parties/:id/regenerate-invite`

Creator/admin. Returns `{ "inviteCode": "..." }`.

## GM observers (read-only GMs)

### `POST /api/parties/join-as-gm`

```json
{ "inviteCode": "..." }
```

Adds the caller as a `PartyGmObserver` on the matching party. **201** returns the full party.

### `POST /api/parties/:id/leave-as-gm`

Removes the caller from `PartyGmObserver`.

## Quests

### `POST /api/parties/:id/quests`

Creator/admin. Body matches the `questSchema`: `{ title, description?, status: "ACTIVE"|"COMPLETED"|"FAILED"|"ABANDONED", rank?, reward?, notes?, points }`.

### `PUT /api/parties/:id/quests/:qid`

Creator/admin. Partial update.

### `DELETE /api/parties/:id/quests/:qid`

Creator/admin.

## Loot

### `POST /api/parties/:id/loot`

Any member. Body `{ name, description?, quantity (≥1), holderCharacterId? }`.

### `PUT /api/parties/:id/loot/:lid` / `DELETE /api/parties/:id/loot/:lid`

Any member. Partial update / delete.

## Examples

```bash
TOKEN="..."
# Create a party with the active character
curl -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"The Frost Wardens","characterId":"<char-uuid>"}' \
  http://localhost:3000/api/parties

# Join with a code from the party owner
curl -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"inviteCode":"ABC...","characterId":"<my-char-uuid>"}' \
  http://localhost:3000/api/parties/join-by-code
```

## See also

- [Party system explanation](../../explanation/party-system.md) — lifecycle and rank progression.
- [Data model](../data-model.md) — `Party`, `PartyMember`, `PartyGmObserver`, `Quest`, `PartyLoot`.
- [API — GM people](gm-people.md) — `/party-members` enriches party data for the GM dashboard.
