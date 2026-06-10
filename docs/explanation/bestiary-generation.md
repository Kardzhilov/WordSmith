---
title: Bestiary generation
summary: How JSON monster files are compiled into browsable markdown at build time, when to re-run the generator, and what consumes the output.
mode: explanation
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Bestiary generation

The bestiary is **not** loaded from the database. It is compiled from static JSON files into static markdown at build time, bundled with the frontend, and rendered by the SPA. This page explains the pipeline so the right step gets re-run after a monster edit.

The script is [`packages/frontend/scripts/generateBestiary.cjs`](../../packages/frontend/scripts/generateBestiary.cjs). The data lives under [`packages/frontend/src/data/monsters/<RANK>/<slug>.json`](../../packages/frontend/src/data/monsters/). The output goes to `packages/frontend/public/docs/bestiary/`.

## Why static generation

Three properties matter:

- **Search and link-share friendly.** Every monster gets its own URL. No JSON-parsing client logic in the critical path.
- **Build-time threat computation.** The threat formula is run once, in CommonJS, against the same `threatConfig.json` the SPA uses. There is no chance the rendered page disagrees with what the live monster form shows.
- **Zero database round-trip.** The bestiary works fully offline (PWA caches the rendered pages) and on a cold backend.

The trade-off is that adding or editing a monster requires a re-run before the change shows up. This is wrapped into `npm -w @wordsmith/frontend run build` so production deploys regenerate automatically.

## Pipeline

```mermaid
flowchart LR
  src["src/data/monsters/&lt;RANK&gt;/*.json"] --> script[generateBestiary.cjs]
  cfg["src/data/threatConfig.json"] --> script
  script --> calc[threatCalculation.cjs]
  calc --> script
  script --> pages["public/docs/bestiary/&lt;slug&gt;.md"]
  script --> index["public/docs/bestiary.md (index)"]
  script --> sidebar["public/docs/_sidebar.md"]
```

The script walks the rank folders, reads every JSON, runs `calculateThreatLevel`, sorts by rank then threat, and writes:

- one markdown page per monster (`public/docs/bestiary/<slug>.md`),
- a sorted index page (`public/docs/bestiary.md`),
- entries in the docsify sidebar so the new pages are reachable in nav.

Duplicate monsters across sources are deduplicated by `(name, rank)` with a priority field — see the script's "Multiple Sources Support" section.

## When to run it

| You changed…                                  | Re-run command                                               |
| --------------------------------------------- | ------------------------------------------------------------ |
| A monster JSON file                            | `make beasts` or `npm -w @wordsmith/frontend run generate-bestiary` |
| `threatConfig.json`                            | `make beasts` *(every monster's threat changes)*             |
| The threat formula (`threatCalculation.cjs`)   | `make beasts`                                                |
| Nothing — only the SPA                         | nothing; `npm run build` re-runs the generator anyway        |

`npm -w @wordsmith/frontend run build` runs `generate-bestiary` and `generate-rules` first, so production builds are always self-consistent. Local dev (`npm run dev`) does **not** auto-regenerate — that's the case to remember.

## What the generator does *not* do

- Validate the monster JSON against a strict schema. Bad data is best-effort handled with defaults. The authoritative schema lives in [monster data format](../reference/monster-data-format.md); a validation step is a candidate for a follow-up.
- Touch the database. Custom monsters (`CustomMonster` rows) are not in the bestiary — the bestiary is the static catalogue only.
- Diff against the previous run. The output directory is rewritten whole on every invocation.

## Custom monsters vs static bestiary

The SPA and the GM dashboard read **both**:

- Static bestiary — built into the bundle, browsable at `/rules/bestiary/<slug>` (or wherever docsify mounts it).
- Custom monsters — pulled from `/api/monsters/custom`, scoped to the authenticated user, shown alongside.

The Initiative Tracker can pull from either. Custom monsters use the same JSON shape so an exported custom monster can be moved into the static catalogue by dropping the JSON into the right rank folder and re-running the generator.

## See also

- [Monster data format](../reference/monster-data-format.md) — the JSON shape.
- [Threat calculation](threat-calculation.md) — the formula `generateBestiary` calls.
- [How to add or update a monster](../how-to/add-or-update-a-monster.md).
- [packages/frontend/src/data/monsters/README.md](../../packages/frontend/src/data/monsters/README.md) — folder-level quick reference.
- [ADR 0011](../adr/0011-static-monster-data-with-build-time-bestiary.md).
