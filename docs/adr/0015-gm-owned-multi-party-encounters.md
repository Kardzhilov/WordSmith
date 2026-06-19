---
title: 0015 — GM-owned multi-party encounters with N-team free-for-all
status: accepted
date: 2026-06-19
deciders: [wordsmith-maintainers]
---

# 0015 — GM-owned multi-party encounters with N-team free-for-all

## Context

The Encounter Builder ([ADR-less feature shipped on the GM page](../../packages/frontend/src/components/GameMasterComponents/EncounterBuilderSubPage.tsx)) originally assumed a single active party where **all** members fight a roster of monsters. The combat simulator hard-coded two sides (`SimulationTeam = 'party' | 'enemy'`) and saved encounters were persisted per-party (`SavedEncounter.partyId` required, routes mounted under `/api/parties/:id/saved-encounters`).

GMs need more: pick **specific** members from **one or more** parties, mix them with monsters, assign every combatant to one of **N teams**, and simulate free-for-all or PvP fights where the last surviving team wins. None of that fits a binary, single-party model.

Confirmed product decisions (from the requesting GM):

1. **N teams**, each able to hold characters and monsters, plus a reserved `enemies` team. Hostility is **pure free-for-all** — any two distinct teams are mutually hostile.
2. **Last team standing** wins; each team is evaluated independently.
3. Saved encounters become **GM-owned** and may reference **multiple** parties/characters.

## Decision

**We generalize the simulator to N string-keyed teams and persist encounters as GM-owned records that reference multiple parties via JSON templates, served from a new `/api/gm/encounters` route.** The old per-party route remains as a deprecated alias for one release.

### Simulator (frontend `logic/encounterSimulator/`)

- `SimulationTeam` becomes `string` (a team id). Hostility is resolved by one pure function `areHostile(aTeamId, bTeamId) = aTeamId !== bTeamId` ([hostility.ts](../../packages/frontend/src/logic/encounterSimulator/hostility.ts)). The reserved `enemies` team and the `isHostileToAll` flag are **labeling / forward-compat only** — they have no runtime effect under free-for-all.
- The win condition generalizes from "party alive XOR enemy alive" to "combat continues while ≥2 distinct living teams remain; the sole surviving team wins, else draw."
- Aggregation reports **per-team** win/survival rates (`teamWinRates: { teamId, winRate }[]`) and a team-id-keyed casualty distribution, replacing the binary `partyWinRate`/`enemyWinRate`. The result-shape change is internal to the frontend (the worker returns plain trial data; the pool aggregates).
- Canonical team ids live in `@wordsmith/shared` (`DEFAULT_PLAYER_TEAM_ID = 'players'`, `ENEMIES_TEAM_ID = 'enemies'`, `defaultEncounterTeams()`) so the simulator, the persistence adapter, and the builder UI agree.

### Contracts (`@wordsmith/shared`)

- New `EncounterTeam { id, label, isHostileToAll? }`.
- Every `EncounterParticipantTemplate` gains an **optional** `team?`; `partyCharacter` also gains optional `partyId?`. Optional in the type, **required at the write boundary** (the `/api/gm/encounters` Zod schema) so legacy rows and the deprecated alias stay valid.
- New `GmEncounter` / `GmEncounterSummary` (API representation; `partyId: string | null`, `teams: EncounterTeam[]`) plus `Create`/`Update` request types.

### Persistence (Prisma)

- We **evolve `SavedEncounter` in place** rather than add a parallel model — it was already GM-owned (`gmUserId`). Migration `20260619092518_gm_owned_encounters` is **purely additive**: `partyId` becomes nullable, a `teams Json @default('[]')` column is added, and a `@@index([gmUserId, updatedAt])` is added for the new list query.
- The `partyId` FK keeps `ON DELETE CASCADE`. This is safe because **new GM-owned encounters store `partyId = null`** (their references live in JSON templates); only legacy single-party rows carry a non-null `partyId`, for which cascade preserves the original behaviour. (Switching to `SET NULL` was rejected: it would orphan legacy rows into a state the read adapter cannot reconstruct.)
- **No data backfill.** A read-time adapter ([gmEncounters.ts](../../packages/backend/src/lib/gmEncounters.ts)) reconstructs legacy rows (`teams = []`, non-null `partyId`) on the fly into `players` + `enemies` teams, materializing the party's **current** members as player-team `partyCharacter` templates.

### Routes & authorization

- New GM-scoped CRUD at `/api/gm/encounters` ([gm-encounters.ts](../../packages/backend/src/routes/gm-encounters.ts)). There is **no GM role gate** anywhere in WordSmith; "GM-owned" means owned by the creating authenticated user, scoped by `gmUserId`.
- Multi-party authorization (closing the IDOR risk): for **each** distinct `partyId` referenced by a `partyCharacter` template, the caller must pass `assertEncounterManager` (creator / admin-gm member / GM observer), and each `characterId` must be a member of **its own** `partyId`. An encounter referencing no party (all monsters) requires ownership only.
- The legacy read path re-validates management before exposing a party's current roster (a GM who lost access to a party no longer sees its members materialized).
- The deprecated alias `/api/parties/:id/saved-encounters` is unchanged behaviourally but now returns a `Deprecation: true` header and a `Link` to the successor.

### Combat integration — teams in the live tracker (Phase 3b / D1-b)

Team assignments follow an encounter from the builder into the **live Initiative Tracker** and persist with the combat session.

- **One unified Start-Combat payload (C1).** A single `StartCombatParticipant` type (`kind: 'character' | 'monster'`, `team`, `teamLabel`, ref) is threaded through one prop (`encounterCombatantsToAdd`) Builder → GameMasterPage → CombatSubPage → InitiativeTracker, replacing the previous monster-only handoff. The tracker maps it to `InitiativeEntry[]` ([startCombatEntries.ts](../../packages/frontend/src/logic/combat/startCombatEntries.ts)).
- **Shared stat-hydration adapter (C2).** Character combat stats resolve through `resolveCharacterCombatantStats` — reuse `linkedStats` when present, otherwise load `/gm/people/character-profile/:id` — so Start Combat and the simulator hydrate identically, including cross-party characters.
- **No `CombatSession.teams` column (C3).** `InitiativeEntry` gains optional `team?` and `teamLabel?`. Because the combat route validates `participants: z.array(z.unknown())` (freeform JSON owned by the frontend, see [api/combat.md](../reference/api/combat.md)), these ride the existing `participants` column — **no schema/migration change**. The tracker derives the team set from participant `team` ids and renders an accessible, colour-blind-safe team legend keyed by id, with labels from `teamLabel` (renamed teams) falling back to `defaultEncounterTeams()` / the id.
- **Known limitation.** `InitiativeRollOptions` (`rollForParty` / `rollForEnemies`) remains binary and is ambiguous under N teams; left unchanged as an explicit follow-up.

## Consequences

**Positive**

- One simulator handles 1-vs-many, many-vs-many, and PvP without special cases; the 2-team path reduces to identical results, so existing simulator tests remain the regression oracle.
- Encounters can mix members across parties and assign monsters to any team.
- Backward compatibility is non-destructive — old saved encounters keep working through the read adapter and the alias, with no migration risk to stored JSON.

**Negative**

- Two API surfaces coexist during the transition (`/api/gm/encounters` and the deprecated alias) until the builder UI migrates and the alias is removed in a later release.
- The legacy adapter does a per-read party-members lookup; bounded and batched on list, but a small read-time cost for legacy rows.
- `difficultySnapshot.partySize` is semantically fuzzy under PvP; kept as-is for now (the snapshot schema is `passthrough`), to be revisited when the builder UI computes per-team difficulty.

**Neutral**

- Contracts live in `@wordsmith/shared` alongside the existing saved-encounter shapes, per [ADR 0010](0010-shared-types-package-for-api-contracts.md). The old `SavedEncounter*` types remain exported during the transition.
- The Prisma model keeps the name `SavedEncounter`; the API representation is `GmEncounter` (DB name ≠ API name, documented in [api/encounters.md](../reference/api/encounters.md)).
