---
title: Data model reference
summary: Every Prisma model in the WordSmith database with its purpose, key fields, and relationships, plus an entity-relationship diagram.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Data model reference

Single-source description of every table in the WordSmith Postgres database. The authoritative file is [packages/backend/prisma/schema.prisma](../../packages/backend/prisma/schema.prisma); this page summarises it for navigation. JSON-typed columns whose internal shape is owned by the frontend are noted as such.

## Entity-relationship overview

```mermaid
erDiagram
  User ||--o{ Character : owns
  User ||--o{ Party : "creates"
  User ||--o{ RefreshToken : has
  User ||--o| UserPreferences : has
  User ||--o{ EmailVerificationToken : has
  User ||--o{ PasswordResetToken : has
  User ||--o{ CustomMonster : authors
  User ||--o{ LinkedCharacter : "links (as GM)"
  User ||--o| GmPeopleData : has
  User ||--o| CombatSession : has
  User ||--o{ PartyGmObserver : observes

  Party ||--o{ PartyMember : has
  Party ||--o{ Quest : tracks
  Party ||--o{ PartyLoot : holds
  Party ||--o{ Campaign : groups
  Party ||--o{ PartyGmObserver : "is observed by"

  Character ||--o{ PartyMember : "is in"
  Character ||--o| SharedStats : "publicly shares"
  Character ||--o{ PartyLoot : "may hold"
  Character ||--o{ CharacterReviewRequest : "has reviews"
```

## Model index

| Model                     | Purpose                                                            | Routes                                                  |
| ------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------- |
| `User`                    | Authenticated account.                                             | `/api/auth`                                             |
| `RefreshToken`            | Server-side hash for a rotating refresh-cookie session.            | `/api/auth/refresh`, `/api/auth/logout`                 |
| `EmailVerificationToken`  | Single-use email-verification token (hashed).                      | `/api/auth/verify-email`, `/api/auth/resend-verification` |
| `PasswordResetToken`      | Single-use password-reset token (hashed).                          | `/api/auth/forgot-password`, `/api/auth/reset-password` |
| `Character`               | Player character document with full RPG sheet.                     | `/api/characters`, `/api/portraits`                     |
| `UserPreferences`         | Per-user UI settings (theme, font, etc.).                          | `/api/preferences`                                      |
| `Party`                   | Group of characters with a creator (default GM).                   | `/api/parties`                                          |
| `PartyMember`             | Membership join: `(partyId, characterId, role)`.                   | `/api/parties/:id/members/*`                            |
| `Quest`                   | Named objective on a party with a status enum.                     | `/api/parties/:id/quests`                               |
| `PartyGmObserver`         | Read-only GM attached to a party they don't own.                   | `/api/parties/join-as-gm`                               |
| `PartyLoot`               | Item the party owns; optional holder character.                    | `/api/parties/:id/loot`                                 |
| `CombatSession`           | One persisted combat per user (singleton).                         | `/api/combat`                                           |
| `CustomMonster`           | GM-authored monster, scoped to one user.                           | `/api/monsters/custom`                                  |
| `SharedStats`             | Public stats snapshot, addressed by `shareToken`.                  | `/api/share`                                            |
| `LinkedCharacter`         | GM-side cached snapshot of someone else's `SharedStats`.           | `/api/linked-characters`                                |
| `Campaign`                | Long-running narrative grouping under a party.                     | `/api/campaigns`                                        |
| `GmPeopleData`            | Singleton JSON document of NPCs and party metadata for one GM.     | `/api/gm/people`                                        |
| `CharacterReviewRequest`  | One row per reviewable item; lifecycle PENDING → APPROVED \| CHANGES_REQUESTED. | `/api/gm/people/character-review/*`         |

## User and authentication

### `User`

Primary account record. Email is unique and lowercased on write. `passwordHash` is a bcrypt hash; never the plaintext.

| Field             | Type        | Notes                                                 |
| ----------------- | ----------- | ----------------------------------------------------- |
| `id`              | `uuid`      | Primary key.                                          |
| `email`           | `string`    | Unique, lowercased, indexed.                          |
| `passwordHash`    | `string?`   | Bcrypt hash. May be null only via account exports.    |
| `displayName`     | `string`    | Free text, 1–80 chars.                                |
| `emailVerifiedAt` | `datetime?` | Null until `EmailVerificationToken` is consumed.      |
| `createdAt`       | `datetime`  | Default `now()`.                                      |
| `updatedAt`       | `datetime`  | Auto-updated.                                         |

### `RefreshToken`

One row per active session. The cookie carries a JWT; the `tokenHash` is a SHA-256 of that JWT used to look the row up server-side. Rotation deletes the old row and inserts a new one; `replacedById` records the chain.

### `EmailVerificationToken`, `PasswordResetToken`

Identical shape: `tokenHash`, `expiresAt`, `usedAt`. Only the hash is stored — the original token only ever lives in the email link.

## Game data

### `Character`

A player character document. Most game-rules fields are scalar columns; richer structures (modifiers, inventory, abilities) are stored as `Json?` columns whose schemas are owned by the frontend types in [packages/frontend/src/types/Character.ts](../../packages/frontend/src/types/Character.ts).

Notable fields:

- `userId` — owner (cascade-deleted with the user).
- `level`, `xp`, `growth`, `growthGain` — progression scalars.
- `currentHealth`, `maxHealth`, `defense`, `regenerationRate`, `currentStamina`, `maxStamina`, `speed`, `shield` — combat scalars.
- `words`, `wordsNum`, `favAbility`, `interjections`, `credits` — character-system scalars.
- `schemaVersion` — incremented when the JSON shape changes; consumed by `characterMigration.ts`.
- JSON fields: `modifiers`, `notes`, `vitalityChecks`, `learnedSkills`, `wordPresets`, `proficientWeapons`, `creatures`, `inventory`, `specialCombatAbilities`, `sharingInfo`, `parties`.
- `portraitFile` — relative filename under `PORTRAIT_STORAGE_DIR` (or null).
- See [character schema reference](character-schema.md) for the full shape including JSON columns.

### `Party`, `PartyMember`, `Quest`, `PartyGmObserver`, `PartyLoot`

A `Party` has one creator (default GM), zero or more `PartyMember` rows (each a character with a role: `standard`, `admin`, or `gm`), and optional `PartyGmObserver` rows for read-only GMs attached by invite. `inviteCode` is a 32-byte random string used by `/api/parties/:id/join`. Quests carry a `QuestStatus` enum (`ACTIVE`, `COMPLETED`, `FAILED`, `ABANDONED`). Loot rows can optionally point at a `holderCharacterId`.

### `CombatSession`

Singleton per user. `participants` is a `Json` array whose internal shape lives in the frontend Initiative Tracker types. `currentParticipantId` references one of those participants by id.

### `CustomMonster`

Per-user authored monster. `data` is the full Monster JSON (same shape as static bestiary files). Unique on `(userId, name, rank)`.

### `SharedStats`, `LinkedCharacter`

`SharedStats` is the public side of character sharing — one row per character, addressed by `shareToken`. `LinkedCharacter` is the GM-side cached pull of someone else's `SharedStats`, addressed by `(gmUserId, shareToken)` and re-fetched via `/api/linked-characters/:id/refresh`.

### `Campaign`, `GmPeopleData`

`Campaign` is a per-party narrative bucket with `title`, optional `notes`, and a `sessionLog` JSON array. `GmPeopleData` is a singleton-per-user JSON document with two arrays (`npcs`, `parties`) used by the GM's "People" tab.

### `CharacterReviewRequest`

One row per reviewable item on a character. Composite uniqueness on `(characterId, itemType, itemKey)` ensures each item has a single row that mutates through its lifecycle. `itemType` is one of `SPECIAL_COMBAT_ABILITY`, `WORD_PRESET`, `LEARNED_SKILL`. `status` is one of `PENDING`, `APPROVED`, `CHANGES_REQUESTED`. See [character review workflow](../explanation/character-review-workflow.md).

## Cascade rules

- `User` deletion cascades to: `Character`, `UserPreferences`, `Party` (via `createdById` — but `Party` has `onDelete` defaulting to restrict in Prisma, so reassign or delete parties first), `RefreshToken`, `*VerificationToken`, `*ResetToken`, `CustomMonster`, `LinkedCharacter`, `GmPeopleData`, `PartyGmObserver`, `CombatSession`.
- `Party` deletion cascades to `PartyMember`, `Quest`, `PartyLoot`, `Campaign`, `PartyGmObserver`.
- `Character` deletion cascades to `PartyMember`, `SharedStats`, `CharacterReviewRequest`. `PartyLoot.holderCharacterId` is set null.

## See also

- [packages/backend/prisma/schema.prisma](../../packages/backend/prisma/schema.prisma) — authoritative source.
- [Character schema](character-schema.md) — full character JSON shape.
- [Shared API types](shared-types.md) — types crossing the wire.
- [Character review workflow](../explanation/character-review-workflow.md) — lifecycle of `CharacterReviewRequest`.
