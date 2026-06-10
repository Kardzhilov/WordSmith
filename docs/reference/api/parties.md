---
title: API — Parties
summary: CRUD for parties, members, quests, loot, invite-code joining, GM observer flow, and ownership transfer.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# API — Parties

All routes under `/api/parties` require `requireAuth` + `requireVerified`. Source: [packages/backend/src/routes/parties.ts](../../../packages/backend/src/routes/parties.ts).

## Visibility model

A party is visible to its **creator**, any user with a character in `PartyMember`, and any registered `PartyGmObserver`. Only the creator can rename, delete, transfer, or change member roles; admins and GM observers can edit quests, loot, and basic party fields via `assertCreatorOrAdmin`.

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
