---
title: 0011 — Static monster data with build-time bestiary
status: accepted
date: 2026-06-10
deciders: [wordsmith-maintainers]
---

# 0011 — Static monster data with build-time bestiary

## Context

The bestiary is read-mostly, edited rarely, and consumed in three places:

- The custom-monster form (real-time threat preview).
- The Initiative Tracker (browse and add to combat).
- A standalone rules-page bestiary view for players to read.

Three storage options:

1. **Database table.** A row per monster, served via an endpoint, edited via an admin UI.
2. **Static JSON files in the repo, loaded at runtime** in the SPA.
3. **Static JSON in the repo, compiled to static markdown at build time** for the rules-page view, with the SPA still reading the JSON at runtime.

Option (1) implies an admin UI we don't have time to build and a deployment workflow (DB seed scripts) for what is essentially editorial content. Option (2) is fine for the SPA but does not give the rules-page view its own URLs (bad for sharing and SEO). Option (3) gets both.

The cost is that "edit a monster" is a two-step workflow: edit JSON + re-run the generator. We accept this for editorial content that changes on the order of once a week, not once a minute.

## Decision

**We will keep monster definitions as static JSON files under [`packages/frontend/src/data/monsters/<RANK>/<slug>.json`](../../packages/frontend/src/data/monsters/) and compile them into static markdown at build time** via [`scripts/generateBestiary.cjs`](../../packages/frontend/scripts/generateBestiary.cjs).

The generator:

- Runs as part of `npm -w @wordsmith/frontend run build` (via the `generate-bestiary` script in `package.json`).
- Reads `threatConfig.json` via a CommonJS twin of `threatCalculation.ts` so the threat numbers it stamps match what the SPA's monster form shows live.
- Writes per-monster markdown to `public/docs/bestiary/<slug>.md`, an index page, and sidebar entries.

User-authored content goes into the `CustomMonster` table ([API — Monsters](../reference/api/monsters.md)), shares the same JSON shape, and is **not** included in the static bestiary.

## Consequences

**Positive**

- Bestiary pages have stable, shareable URLs.
- Threat numbers cannot drift between the bestiary and the live monster form — both call the same formula with the same config.
- Offline-first: the PWA cache serves the bestiary without backend.

**Negative**

- Adding a monster requires running the generator before the change appears in dev. The build script automates this for production deploys.
- The generator does not strictly validate the JSON shape; bad data is best-effort handled with defaults. Tracked as a follow-up.

**Neutral**

- Custom monsters use the same shape — exporting one and dropping the JSON into a rank folder is a valid path to promote a community monster into the static bestiary.
