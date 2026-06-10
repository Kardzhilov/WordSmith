---
title: Add or update a monster
summary: Edit a static monster JSON, regenerate the bestiary, and confirm the change in the SPA.
mode: how-to
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Add or update a monster

## Before you start

- You know the monster's rank (`F` to `S`).
- The dev environment is running.
- Read the shape at [reference/monster-data-format.md](../reference/monster-data-format.md) once.

## 1. Place the file

Static monsters live under [`packages/frontend/src/data/monsters/<RANK>/<slug>.json`](../../packages/frontend/src/data/monsters/). One file per monster.

```bash
# New rank-E monster called "Cave Bat"
mkdir -p packages/frontend/src/data/monsters/E
touch packages/frontend/src/data/monsters/E/cave-bat.json
```

The filename should be the kebab-case `name`. The folder must match `rank`.

## 2. Write the JSON

Copy the [canonical example](../reference/monster-data-format.md#canonical-example) and adjust. Minimal viable shape:

```json
{
  "name": "Cave Bat",
  "description": "A small, fast-moving bat that swarms low-ceilinged passages.",
  "health": 6,
  "defense": 8,
  "actions": 2,
  "speed": 12,
  "movement_types": ["Fly"],
  "attacks": [
    { "name": "Bite", "toHit": "+3", "damage": "1d4", "range": "Melee", "target": "Single", "exertion": 1 }
  ],
  "restCheck": 6,
  "immunities": [],
  "size": "Tiny",
  "type": ["Beast"],
  "rank": "E",
  "attitude": "Hostile"
}
```

> [!WARNING]
> Do **not** include a `threatLevel` field. The bestiary generator computes it from [`threatConfig.json`](../reference/threat-config.md).

## 3. Regenerate the bestiary

```bash
npm -w @wordsmith/frontend run generate-bestiary
# or
make beasts
```

Expected output ends with a summary count of monsters written. Errors call out the offending JSON file.

The output goes to `packages/frontend/public/docs/bestiary/`. Commit both the JSON and the regenerated markdown.

## 4. Verify in the SPA

Restart `npm run dev` (the generator output is read at build time, but the SPA also reads the JSON files directly — both are now consistent).

In the browser:

- Visit `/rules/bestiary/cave-bat` (or the slug you chose). The page should render with the computed threat level.
- Open the GM Initiative Tracker → **Add monster** → bestiary → rank E. The new monster appears in the picker.

## 5. Editing an existing monster

The workflow is identical: edit the JSON, re-run the generator, commit both. Threat numbers will update wherever the bestiary is rendered.

## 6. Removing a monster

Delete the JSON, re-run the generator, commit the deletion of the JSON *and* of the markdown page. The Initiative Tracker will no longer offer the monster; existing combat sessions that referenced it keep working (the data is denormalised into the session).

## Adding via the SPA instead

GMs can also author custom monsters in the UI; they are stored per-user in `CustomMonster` and never enter the static bestiary. See [api/monsters.md](../reference/api/monsters.md).

## See also

- [Monster data format reference](../reference/monster-data-format.md).
- [Threat configuration reference](../reference/threat-config.md).
- [Bestiary generation explanation](../explanation/bestiary-generation.md).
- [packages/frontend/src/data/monsters/README.md](../../packages/frontend/src/data/monsters/README.md).
