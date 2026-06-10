---
title: Sharing and linked characters
summary: How a player exposes a read-only stats snapshot via a share token, and how a GM caches a copy as a LinkedCharacter.
mode: explanation
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Sharing and linked characters

WordSmith has two distinct sharing surfaces, each owned by one side of the relationship:

- **`SharedStats`** — the *player's* opt-in public snapshot of one of their characters, addressed by an opaque token.
- **`LinkedCharacter`** — the *GM's* cached pull of someone else's snapshot, scoped to their account.

Either party can sever the link. The model intentionally avoids accounts-following-accounts: a token leak only ever exposes one character's stats, and a GM never gains write access to a player's character.

## Player side: `SharedStats`

The player enables sharing on a character by calling `POST /api/share/:characterId` with the stats payload they want to expose. The backend either reuses an existing `shareToken` for that character or generates one of the form `wS_<base64url>`:

```ts
function generateShareToken(): string {
  return `wS_${randomBytes(8).toString('base64url')}`;
}
```

The token is **stable across updates** — refreshing the snapshot does not rotate the token, so any GMs already linked keep working. Revoking sharing is `DELETE /api/share/:characterId`: the row is removed, the token becomes unknown, and any `LinkedCharacter` pointing at it will get `410 SHARE_REVOKED` on its next refresh.

`GET /api/share/:token` is **public** — anyone with the token can read the snapshot. By design: the token is the capability.

## GM side: `LinkedCharacter`

A GM pastes a share token into the GM dashboard. The frontend calls `POST /api/linked-characters` with `{ shareToken }`; the backend looks up the share, copies the stats into `cachedStats`, and stores the link as `(gmUserId, shareToken)`.

The `LinkedCharacter` row is **per-GM** — two GMs linking the same player both get their own row. Each row carries:

- `characterName` — captured at link time for display.
- `cachedStats` — the last-fetched snapshot.
- `lastFetched` — when it was pulled.
- `status` — `linked` or `revoked` (set when the upstream share is gone).

Refresh is explicit: `POST /api/linked-characters/:id/refresh` re-fetches the source `SharedStats` and updates the cache. If the source has been deleted, the row is marked `revoked` and `410 SHARE_REVOKED` is returned. The GM can then choose to delete the dead link.

## Lifecycle

```mermaid
sequenceDiagram
  actor Player
  participant PlayerSPA
  participant API
  actor GM
  participant GMSPA
  participant DB
  Player->>PlayerSPA: Enable sharing on character
  PlayerSPA->>API: POST /api/share/<charId> { stats }
  API->>DB: UPSERT SharedStats (token stable)
  API-->>PlayerSPA: 200 { shareToken: wS_..., stats }
  Note over Player,GM: Player sends token to GM out-of-band
  GM->>GMSPA: Paste token
  GMSPA->>API: POST /api/linked-characters { shareToken }
  API->>DB: SELECT SharedStats by token
  API->>DB: UPSERT LinkedCharacter (gmUserId, shareToken, cachedStats)
  API-->>GMSPA: 201 LinkedCharacter
  GM->>GMSPA: Click refresh later
  GMSPA->>API: POST /api/linked-characters/<id>/refresh
  alt source still shared
    API->>DB: UPDATE LinkedCharacter (new cachedStats)
    API-->>GMSPA: 200 LinkedCharacter
  else source revoked
    API->>DB: UPDATE LinkedCharacter status=revoked
    API-->>GMSPA: 410 SHARE_REVOKED
  end
```

## What's actually in `stats`

The schema is `Json` — the frontend decides the shape. In practice the SPA writes the same scalars the GM dashboard reads via `/api/gm/people/character-stats/:characterId`: HP, stamina, defense, speed, regeneration, level, words, etc. Stable-id items (the three reviewable arrays) are **not** included — review state is a player/GM workflow, not a sharing one.

## Sharing vs party membership

These are independent mechanisms with different threat models:

| Aspect              | Sharing (`SharedStats` / `LinkedCharacter`) | Party membership (`PartyMember` / `PartyGmObserver`) |
| ------------------- | ------------------------------------------- | --------------------------------------------------- |
| Granularity         | One character                                | One party (potentially many characters)             |
| Auth requirement    | None for reads (token is capability)         | Authenticated user with party-visibility            |
| Revocation          | Owner deletes the share row                  | Owner removes the member or kicks the observer      |
| Writes              | None — read-only                             | Member can edit shared party fields                 |
| Used for combat     | Source of `LinkedCharacter` in Init Tracker  | Live characters in Init Tracker                     |

A GM running a party usually relies on party membership (rich, live, requires accounts). Sharing is the fallback when the player doesn't have or want an account in that party context — e.g. one-shot guests at the table.

## Known caveat

A stale path reference to `/gm/shared-stats` exists in [`linkedCharactersUtils.ts`](../../packages/frontend/src/logic/utils/linkedCharactersUtils.ts). The live endpoints are `/api/share/*` and `/api/linked-characters/*`. The reference predates the route consolidation and should be migrated — recorded in [architecture — known inconsistencies](architecture.md#known-inconsistencies).

## See also

- [API — Share](../reference/api/share.md).
- [API — Linked characters](../reference/api/linked-characters.md).
- [Data model](../reference/data-model.md) — `SharedStats`, `LinkedCharacter`.
- [Party system](party-system.md) — the other way to grant a GM visibility.
