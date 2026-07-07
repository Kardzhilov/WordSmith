# WordSmith

<p align="center">
  <img src="./Icon.png" alt="WordSmith brand mark" width="144" height="144">
</p>

<p align="center">
  <strong>A Web TTRPG for colaborative play, party coordination, and encounter planning.</strong>
</p>

This project acts as both as the home of the rules for the TTRPG and also as a tool for player characters in the form of dynamic character sheets, and GM tools for Planning encounters and having an overview of your players characters. 
In WordSmith a lot of elements are set up to automatically adjust as you level up. This would mean a lot of work erasing and calculating things if it were to be played using pen and paper, so instead I have created this webapp which does all of that for you. 

The project is a full-stack web app: a React frontend, an Express API, PostgreSQL persistence through Prisma, and shared TypeScript contracts between the two. The README is the product entrance; deeper setup, API, architecture, and operations material lives in [the docs](docs/index.md).

## Product Tour

| For players | For Game Masters | At the table |
| --- | --- | --- |
| Maintain characters, words, abilities, inventory, notes, and party links. | Build encounters from monsters and party members, save drafts, and run quick simulations. | Track initiative, teams, monster health, linked character stats, and active turns during combat. |

### Screenshots

![WordSmith Encounter Builder showing a party-backed draft with a goblin, a player character, team assignments, threat summary, and simulator controls.](docs/assets/readme/encounter-builder.png)

![WordSmith Combat Tracker showing round controls, team labels, a goblin NPC, and a player character in initiative.](docs/assets/readme/combat-tracker.png)

![WordSmith Character Workspace showing Vera Dawnbrook's level, health, stamina, defense, regeneration, speed, and word slots.](docs/assets/readme/character-workspace.png)

## What WordSmith Supports

### Player Workspace

- Character sheets with stats, growth, words, abilities, inventory, notes, and portraits.
- Party membership and shared character data so the GM can reference current table state.
- Offline-aware frontend behavior for character work, with synchronization handled by the app services.

### GM Workspace

- Bestiary browsing and monster-backed encounter drafting.
- Party-aware encounter building with saved encounters, teams, threat summaries, and simulation support.
- Combat tracking for initiative, participants, monster health, turn flow, and encounter handoff.

### Rules And Reference

- In-app rules pages generated from local rules content.
- Shared API contracts between frontend and backend to keep client/server assumptions explicit.
- Dev documentation for setup, configuration, commands, APIs, architecture, runbooks, and ADRs.

## Start Here

- [Documentation home](docs/index.md) for the full map.
- [Getting started](docs/tutorials/getting-started.md) for local development setup.
- [Create your first character](docs/tutorials/create-your-first-character.md) for the player path.
- [Run your first encounter as GM](docs/tutorials/run-your-first-encounter-as-gm.md) for the GM path.

## Technical Notes

WordSmith is an npm workspaces monorepo with three main packages:

```text
packages/frontend   React + Vite + MUI single-page app
packages/backend    Express + Prisma + PostgreSQL REST API
packages/shared     Shared TypeScript API contracts and types
```

For exact commands and environment variables, use the docs instead of copying setup fragments from this README:

- [CLI commands](docs/reference/cli-commands.md)
- [Configuration reference](docs/reference/configuration.md)
- [API reference](docs/reference/api/index.md)
- [Architecture](docs/explanation/architecture.md)
- [Runbooks](docs/runbooks/index.md)
- [Architecture decision records](docs/adr/README.md)

## Contributing

Start with [the documentation index](docs/index.md), then follow the relevant tutorial or reference page for your change. The repository also includes agent guidance in [AGENTS.md](AGENTS.md) for AI-assisted implementation, review, and verification workflows.

## License

This project is licensed under the Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License (CC BY-NC-SA 4.0). 

This means you are free to:
- Share — copy and redistribute the material in any medium or format
- Adapt — remix, transform, and build upon the material

Under the following conditions:
- Attribution — You must give appropriate credit, provide a link to the license, and indicate if changes were made.
- NonCommercial — You may not use the material for commercial purposes.
- ShareAlike — If you remix, transform, or build upon the material, you must distribute your contributions under the same license as the original.

For more details, see the [LICENSE](./LICENSE) file or visit [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
