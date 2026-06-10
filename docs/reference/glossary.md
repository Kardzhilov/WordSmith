---
title: Glossary
summary: Canonical one-line definitions for every WordSmith domain term, linked to the page where each is described in full.
mode: reference
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Glossary

Single source of truth for WordSmith vocabulary. Every term is defined exactly once. When two pages need the same term, they link here. Entries are alphabetical.

## Domain entities

**Access token** — A short-lived (default 15 min) HS256-signed JWT issued at login. Sent on every authenticated request as `Authorization: Bearer <token>`. Held in frontend memory only; never persisted to storage. See [explanation/authentication.md](../explanation/authentication.md).

**Action** — A discrete combat operation a combatant can spend stamina on (attack, dodge, rest, etc.). The number of actions available per turn is derived from current stamina by [`actionCount.ts`](../../packages/frontend/src/logic/combat/actionCount.ts). See [explanation/combat-system.md](../explanation/combat-system.md).

**Bestiary** — The static catalog of monster definitions under [`packages/frontend/src/data/monsters/`](../../packages/frontend/src/data/monsters/), grouped by rank. Compiled into browsable markdown by `generateBestiary.cjs` at build time.

**Campaign** — A long-running narrative grouping owned by a Game Master. Backed by the `Campaign` Prisma model; the in-app GM Notes feature currently stores some campaign content in browser local storage as well.

**Character** — A player-controlled persona. Holds stats, words, skills, inventory, abilities, and an optional portrait. Owned by a single user; may be a member of a party. Persisted via `/api/characters`. See [reference/character-schema.md](character-schema.md).

**Combat session** — A persisted snapshot of an in-progress encounter (initiative order, current turn, combatant state). Backed by the `CombatSession` Prisma model and `/api/combat`.

**Custom monster** — A monster authored by a Game Master, stored per-user in the `CustomMonster` table and exposed via `/api/monsters`. Distinct from the static bestiary.

**Encounter** — A combat scenario the GM runs against a party. WordSmith has no first-class `Encounter` entity yet; the running encounter is the active combat session.

**Game Master (GM)** — The user running a party. May own multiple parties, manage NPCs, observe linked characters, and approve or request changes on character review submissions.

**GM observer** — A non-owner GM granted read access to a party. Modeled by `PartyGmObserver`.

**Invite code** — A short opaque string a party owner shares to let a player join their party via `/api/parties/:id/join`.

**Level** — The integer progression number on a character (1, 2, 3, …). Levelling consumes XP and grants stat / word / skill rewards configured in [`leveling.json`](../../packages/frontend/src/data/leveling.json).

**Linked character** — A read-only snapshot of a player's character that a GM can attach to their party view via `/api/linked-characters`. Distinct from live character data.

**Monster** — A non-player combatant from the bestiary or a custom-monster entry. Has a rank, stats, damage types, and optional immunities/vulnerabilities.

**NPC** — A non-player character authored by a GM as part of `GmPeopleData`. Distinct from a monster: NPCs are story actors, monsters are combat actors.

**Party** — A group of player characters owned by one user (the GM by default). Holds members, optional GM observers, quests, loot, and a rank. Backed by the `Party` Prisma model and `/api/parties`.

**Party rank** — The party's collective progression level, advanced by [`partyRankUp.ts`](../../packages/frontend/src/logic/partyRankUp.ts). Drives encounter difficulty calibration in the combat simulator.

**Player** — A user who controls one or more characters. The default role for any registered user. A player becomes a GM the moment they create a party.

**Portrait** — An uploaded image (PNG/JPEG, processed by `sharp`) attached to a character. Stored on the backend filesystem under `PORTRAIT_STORAGE_DIR` and served via `/api/portraits/:id`.

**Quest** — A named objective attached to a party with a status (open, completed, etc.). Modeled by `Quest`.

**Rank** — The discrete tier of a monster (e.g. `rank-1`, `rank-2`). Drives base stat scaling and folder layout under `data/monsters/`.

**Refresh token** — A long-lived (default 7 days) HS256-signed JWT delivered as an HttpOnly cookie scoped to `/api/auth`. The hash is stored server-side in `RefreshToken`. Each refresh rotates it: the old token is revoked and a new one is issued. See [explanation/authentication.md](../explanation/authentication.md).

**Review request** — A `CharacterReviewRequest` row representing a player asking the GM to approve a change to their character (level-up, new word, etc.). Lifecycle: `PENDING` → `APPROVED` | `CHANGES_REQUESTED`. See [explanation/character-review-workflow.md](../explanation/character-review-workflow.md).

**Shared stats** — A token-gated public snapshot of a character's stats, exposed via `/api/share`. Lets a player share a read-only view without exposing their account.

**Skill** — A non-numeric capability listed on a character (e.g. *Lockpicking*). Distinct from a stat. See [reference/character-schema.md](character-schema.md).

**Species** — A character's origin, with starting stat bonuses defined in [`speciesStartStats.json`](../../packages/frontend/src/data/speciesStartStats.json).

**Stamina** — A combatant's per-encounter resource consumed by actions. The stamina-to-action curve is in [`actionCount.ts`](../../packages/frontend/src/logic/combat/actionCount.ts).

**Stat** — A numeric attribute on a character (Strength, Agility, etc.). Distinct from a *word* or a *skill*.

**Threat level** — A computed integer summarising how dangerous a monster is, used by the GM tooling and combat simulator. Computed by [`threatCalculation.ts`](../../packages/frontend/src/logic/utils/threatCalculation.ts) from weights in [`threatConfig.json`](../../packages/frontend/src/data/threatConfig.json). See [explanation/threat-calculation.md](../explanation/threat-calculation.md).

**User** — An authenticated account. Backed by the `User` Prisma model. Owns characters, parties, custom monsters, preferences, and review requests.

**Verification token** — A single-use opaque token emailed to a new user; consuming it sets `User.emailVerifiedAt`. Modeled by `EmailVerificationToken`.

**Word** — A custom-named character ability or trait, stored as part of the character document. Distinct from a stat (numeric) and a skill (non-numeric capability label).

**XP** — Experience points awarded to characters. Accumulating enough XP triggers a level via `processXpGain()`.

## Roles

- **Player** — owns characters, joins parties via invite codes.
- **Party owner / GM** — owns a party; manages members, NPCs, monsters, combat.
- **GM observer** — read-only attached to a party they do not own.
- **Site operator** — runs the deployment; not represented in the data model.

## See also

- [Character schema](character-schema.md) — full shape of a character document.
- [Data model](data-model.md) — ER diagram of every Prisma model.
- [Architecture](../explanation/architecture.md) — how the systems fit together.
