---
title: WordSmith Documentation
summary: Landing page and audience map for the WordSmith documentation set.
mode: explanation
status: stable
last_updated: 2026-07-07
owners: [wordsmith-maintainers]
---

# WordSmith Documentation

WordSmith is a TTRPG companion web app for players and Game Masters. This site holds everything that is not source code: how to set up a dev environment, how to run the app, how the systems fit together, and why we chose what we chose.

## Where to start

| You are…                    | Start here                                                                              |
| --------------------------- | --------------------------------------------------------------------------------------- |
| A new contributor           | [tutorials/getting-started.md](tutorials/getting-started.md)                            |
| A player using the app      | [tutorials/create-your-first-character.md](tutorials/create-your-first-character.md)    |
| A Game Master using the app | [tutorials/run-your-first-encounter-as-gm.md](tutorials/run-your-first-encounter-as-gm.md) |
| Someone operating the app   | [runbooks/index.md](runbooks/index.md)                                                  |
| An AI coding agent          | [../AGENTS.md](../AGENTS.md)                                                            |

## Map of `docs/`

```mermaid
flowchart LR
  Root["docs/index.md"] --> Tut["tutorials/<br/>(learn)"]
  Root --> How["how-to/<br/>(do)"]
  Root --> Ref["reference/<br/>(look up)"]
  Root --> Exp["explanation/<br/>(understand)"]
  Root --> ADR["adr/<br/>(decisions)"]
  Root --> Run["runbooks/<br/>(operate)"]
  Tut --> Started["getting-started.md"]
  Ref --> Conf["configuration.md"]
  Ref --> API["api/"]
  Ref --> Gloss["glossary.md"]
  Exp --> Arch["architecture.md"]
```

## Sections

- **[Tutorials](tutorials/)** — Learning-oriented, linear walkthroughs. Read these end-to-end.
- **[How-to](how-to/)** — Task-oriented recipes for specific changes (add an endpoint, write a test, configure SMTP).
- **[Reference](reference/)** — Information-oriented and exhaustive: env vars, CLI commands, every API endpoint, the data model, and the [glossary](reference/glossary.md).
- **[Explanation](explanation/)** — Understanding-oriented prose: architecture, authentication design, threat calculation, combat system, character review workflow.
- **[ADRs](adr/)** — Architecture Decision Records, append-only.
- **[Runbooks](runbooks/)** — On-call procedures: backup, restore, secret rotation, deploy, incident triage.

## Documentation conventions

These docs follow [documentation-best-practices.md](documentation-best-practices.md) — the Diátaxis split, YAML frontmatter, Mermaid for diagrams, and ADRs in Nygard format. Every page declares an `owners` field and a `last_updated` date so stale content is easy to flag.

## See also

- [README.md](../README.md) — product and brand overview; setup lives in [tutorials/getting-started.md](tutorials/getting-started.md).
- [AGENTS.md](../AGENTS.md) — operational context for AI agents.
- [runbooks/index.md](runbooks/index.md) — operational procedures for backups, restores, secret rotation, deploys, and incidents.
- [llms.txt](llms.txt) — curated link index for LLM consumption.
