---
title: API — Campaigns
summary: Per-party narrative records owned by any party member.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# API — Campaigns

All routes under `/api/campaigns` require `requireAuth` + `requireVerified`. Source: [packages/backend/src/routes/campaigns.ts](../../../packages/backend/src/routes/campaigns.ts).

Visibility is **party-member-scoped**: any user who created the party or has a character in `PartyMember` may read and write its campaigns. GM observers do **not** get access here (unlike `/api/parties`).

> [!NOTE]
> Some GM Notes content lives in browser local storage in addition to this table — see [explanation/gm-tools.md](../../explanation/gm-tools.md).

## `GET /api/campaigns?partyId=<uuid>`

Lists campaigns for the given party, newest-first. **403 FORBIDDEN** if the caller is not a party member.

## `POST /api/campaigns`

```json
{
  "partyId": "<uuid>",
  "title": "The Frostfall Cycle",
  "notes": "Optional long-form text",
  "sessionLog": []
}
```

**201 Created** — the new `Campaign`.

## `PUT /api/campaigns/:id`

Partial update. **404 NOT_FOUND** if id is unknown; **403 FORBIDDEN** if the caller is not a member of the campaign's party.

## `DELETE /api/campaigns/:id`

**204 No Content** on success.

## Example

```bash
curl -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"partyId":"<uuid>","title":"The Frostfall Cycle"}' \
  http://localhost:3000/api/campaigns

curl "http://localhost:3000/api/campaigns?partyId=<uuid>" \
  -H "Authorization: Bearer $TOKEN"
```

## See also

- [Data model](../data-model.md) — `Campaign`.
- [GM tools explanation](../../explanation/gm-tools.md).
