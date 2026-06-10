# Documentation Best Practices

How to write and organize markdown documentation in a repository so that both
AI coding assistants and human readers can navigate it, trust it, and act on
it. Synthesized from primary sources current as of 2026 and cited inline.

## 1. Directory layout

The whole point of a `docs/` folder is to make documentation **discoverable
in a predictable place** and to keep `README.md` short. Every modern source
on agent context — GitHub Copilot, Anthropic Claude Code, Cursor, Aider —
agrees that predictable filenames and locations matter more than any
particular convention [1][2][3][4].

```text
repo-root/
├── README.md              # Orientation only — what the project is + links into docs/
├── AGENTS.md              # Operational context for AI coding agents (build/test/lint/gotchas)
├── CONTRIBUTING.md        # How outside contributors propose changes
├── LICENSE
├── CHANGELOG.md           # Version-keyed user-facing changes (Keep a Changelog format)
└── docs/
    ├── index.md           # Landing page: one-paragraph overview + map of docs/
    ├── llms.txt           # Curated link index for LLMs (optional, see §7.2)
    ├── tutorials/         # Learning-oriented (Diátaxis: tutorials)
    │   └── getting-started.md
    ├── how-to/            # Task-oriented (Diátaxis: how-to guides)
    │   ├── add-a-feature-x.md
    │   └── deploy-to-production.md
    ├── reference/         # Information-oriented (Diátaxis: reference)
    │   ├── configuration.md
    │   ├── api/
    │   └── glossary.md
    ├── explanation/       # Understanding-oriented (Diátaxis: explanation)
    │   ├── architecture.md
    │   └── threat-model.md
    ├── adr/               # Architecture Decision Records (one decision per file)
    │   ├── 0001-record-architecture-decisions.md
    │   └── 0002-choose-postgres-over-mysql.md
    └── runbooks/          # Operational procedures for incidents and on-call
        └── database-failover.md
```

Two structural rules everything below depends on:

1. **One topic per file.** Pages are atomic. AI retrieval, full-text search,
   and humans on small screens all benefit when a single file answers a
   single question [5].
2. **Stable filenames are URLs.** Renaming or moving a file breaks every
   link, citation, and AI-cached reference to it. Treat filenames as part
   of the public API of the docs.

```mermaid
flowchart LR
  README["README.md<br/>(orientation, &lt;60s)"] --> Index["docs/index.md"]
  README --> Agents["AGENTS.md<br/>(AI agents)"]
  Index --> Tut["tutorials/"]
  Index --> How["how-to/"]
  Index --> Ref["reference/"]
  Index --> Exp["explanation/"]
  Index --> ADR["adr/"]
  Index --> Run["runbooks/"]
  Agents --> Index
  Agents --> ADR
```

## 2. The Diátaxis split

Daniele Procida's Diátaxis framework [5] is the most widely adopted
information architecture for technical documentation in 2026, used by Django,
NumPy, Cloudflare, Gatsby, and the GOV.UK design system. It separates pages
by the **user's goal in that moment**, not by topic.

| Mode            | User goal                  | Voice            | Example title                              |
| --------------- | -------------------------- | ---------------- | ------------------------------------------ |
| **Tutorial**    | "I want to learn."         | Teacher to pupil | *Build your first feature in 30 minutes*   |
| **How-to guide**| "I want to solve X."       | Recipe           | *How to deploy to production*              |
| **Reference**   | "I need to look this up."  | Encyclopaedia    | *Configuration options*                    |
| **Explanation** | "I want to understand."    | Essay            | *Why we chose event sourcing*              |

> "Crossing or blurring the boundaries described in the map is at the heart
> of a vast number of problems in documentation." — Diátaxis [5]

A few practical consequences:

- **Tutorials** are linear, opinionated, and never branch. The reader copies
  exact commands and gets a working result. They are not the place to
  enumerate options.
- **How-to guides** assume competence. Each one solves *one* concrete task
  and links out to reference for parameters.
- **Reference** is alphabetized, exhaustive, and dry. Every option, flag,
  field, and endpoint is listed even if rarely used.
- **Explanation** is the only mode where prose may wander. Architecture
  rationale, design trade-offs, and historical context belong here.

If a page tries to be more than one mode, split it. AI retrieval also
suffers from category blur: a tutorial that drifts into reference pollutes
both queries.

## 3. Page anatomy

Every page in `docs/` should follow the same skeleton so readers (and LLM
chunkers) can predict where information lives.

### 3.1 Frontmatter

Use YAML frontmatter at the top of every page. Modern static-site
generators (Docusaurus, MkDocs Material, Astro Starlight) consume it, and
LLM retrievers use it as high-signal metadata [6].

```markdown
---
title: How to deploy to production
summary: Step-by-step deploy from a clean main branch to the prod cluster.
mode: how-to                    # tutorial | how-to | reference | explanation
status: stable                  # draft | stable | deprecated
last_updated: 2026-05-14
owners: [platform-team]
applies_to: ["v3.x"]            # Optional: version or component scope
---
```

The `summary` field matters disproportionately: it is what an LLM sees first
when ranking pages, and it is what a docs landing page can render as a
preview. Keep it under 25 words and lead with the verb.

### 3.2 Heading hierarchy

- Exactly one `# H1` per file, matching `title` in the frontmatter.
- `## H2` for major sections; `### H3` for sub-sections. Avoid `####` and
  deeper — if you need them, the page is too big and should be split.
- Heading text should be a phrase someone would actually search for, not
  a label. *"Configure TLS termination"* beats *"TLS"*.

LLM chunkers split on heading boundaries; deep nesting produces tiny chunks
that lose context, while flat hierarchies produce chunks that retrieve
predictably [7].

### 3.3 Length and density

- Target **300–1500 words per page**. Below 300, merge into a parent page or
  add detail. Above 1500, the page is doing more than one job — split it.
- Lead each section with its conclusion. A reader (or AI) skimming should
  be able to stop after the first paragraph of each `##` and still know
  what the page says. This is sometimes called the *inverted-pyramid* style
  in technical writing [8].
- Prefer **lists, tables, and code blocks** over paragraphs whenever the
  content is enumerable. Paragraphs hide structure from both humans and
  retrieval systems.

### 3.4 Examples are mandatory

Every reference page documents at least one concrete example. Every how-to
guide ends in a copy-pasteable command block. Stripe's API reference is the
canonical illustration: every endpoint shows a runnable request and a real
response [9]. Examples are evidence — prose is interpretation.

### 3.5 Cross-linking

- Use **relative links** within `docs/` (`../reference/configuration.md`),
  not absolute URLs. They survive forks, mirrors, and offline reads.
- Link the **first mention** of a concept to its reference or glossary
  entry. Do not link every mention.
- Never write *"see above"* or *"see below"*. Position is unstable;
  named-anchor links (`[see §3.2](#32-heading-hierarchy)`) are not.

## 4. Writing style for AI + humans

Both audiences reward the same things: short sentences, concrete nouns,
explicit constraints, no euphemism. A few specific rules pay back
disproportionately for AI consumption:

- **Define terms on first use** and put the definition in `reference/glossary.md`.
  LLMs do better with a single canonical definition than with synonyms
  scattered across pages.
- **Use the same word for the same thing.** Pick *"user"* or *"account"*
  and stick with it across the docs. Synonym-soup ("user / account /
  member / principal") is the single most common cause of AI confusion in
  documentation audits [10].
- **State the constraint, not the prohibition.** *"Maximum payload size is
  10 MB"* is searchable; *"don't send large payloads"* is not.
- **Write in the active voice with explicit subjects.** *"The deploy script
  reads `.env.production`"* beats *"`.env.production` is read on deploy"*.
- **Avoid time-relative language.** *"Recently"*, *"new"*, *"upcoming"*
  rot. Use dated facts: *"As of v3.2 (2026-04)…"*.
- **Pin down units and time zones** in every numeric quantity. *"5 minutes"*,
  *"512 MiB"*, *"2026-05-14T10:00Z"*.
- **Mark uncertainty explicitly.** *"This is the recommended path; the
  alternative is documented in [explanation/scaling.md]."* LLMs (and
  juniors) treat all prose as equally authoritative unless told otherwise.

### 4.1 Code blocks

- Always include a language tag: ` ```bash `, ` ```ts `, ` ```yaml `. Some
  renderers and most retrievers use it for syntax-aware indexing.
- Prefix shell commands with `$` only when output is shown alongside;
  otherwise keep them clean for copy-paste.
- Mark substitutions explicitly: `<your-project-id>`, not `your_project_id`.
- Show the **expected output** for any command whose result is not obvious.

### 4.2 Callouts

Most renderers support GFM alerts (`> [!NOTE]`, `> [!WARNING]`, `> [!TIP]`),
which are visually distinct in GitHub, Obsidian, and most static-site
generators in 2026 [11]. Use them sparingly; overused, they become noise.

```markdown
> [!WARNING]
> Running `db:reset` is irreversible in production. Take a snapshot first.
```

## 5. Diagrams with Mermaid

> "Doc-Rot is a Catch-22 that Mermaid helps to solve." — Mermaid [12]

Diagrams in repository documentation should be **text-based** (Mermaid,
PlantUML, or D2). Binary PNG/PDF diagrams are diff-hostile, drift silently,
and are nearly opaque to LLMs. Mermaid is the safest default in 2026
because GitHub, GitLab, Bitbucket, Obsidian, and most static-site generators
render it natively without plugins.

| Diagram type        | Use it for                                                      |
| ------------------- | --------------------------------------------------------------- |
| `flowchart`         | High-level data or control flow; default choice                 |
| `sequenceDiagram`   | Interactions between services, request/response flows           |
| `stateDiagram-v2`   | Lifecycle of an entity (order, session, document)               |
| `erDiagram`         | Database schema reference                                       |
| `C4Context`/`C4Container` | System architecture (see §6.2)                            |
| `gantt`             | Roadmaps, release plans                                         |

Keep diagrams small. A diagram with more than ~15 nodes is usually two
diagrams pretending to be one. Co-locate the diagram with the prose that
explains it; never reference a diagram from a different file.

```mermaid
sequenceDiagram
    actor User
    participant Web
    participant API
    participant DB
    User->>Web: Submit form
    Web->>API: POST /orders
    API->>DB: INSERT order
    DB-->>API: order_id
    API-->>Web: 201 Created
    Web-->>User: Confirmation
```

## 6. Architectural documentation

### 6.1 ADRs — for decisions, not designs

Michael Nygard's original argument still holds: *"Large documents are never
kept up to date. Small, modular documents have at least a chance at being
updated."* [13] An Architecture Decision Record captures **one** significant
decision, immutably, with five sections: **Title · Status · Context ·
Decision · Consequences** [13].

Write an ADR when:

- The decision is hard to reverse (framework choice, persistence boundary,
  API contract, auth model).
- It crosses team boundaries or affects non-functional requirements.
- You expect someone to ask *"why did we do this?"* in 3–12 months.

Don't write an ADR for routine refactors, naming choices, or local
implementation details.

When a decision is later reversed: *"If a decision is reversed, we will
keep the old one around, but mark it as superseded."* [13] Never edit
history — that destroys the value of the log for both humans and AI.

**Minimal ADR template** (`docs/adr/NNNN-short-title.md`):

```markdown
---
title: 0007 — Use PostgreSQL for primary storage
status: accepted          # proposed | accepted | superseded by ADR-NNNN | deprecated
date: 2026-05-14
deciders: [alice, bob, carol]
---

# 0007 — Use PostgreSQL for primary storage

## Context
What forces are at play? What constraints, requirements, or prior decisions
are relevant?

## Decision
The single sentence: *"We will …"*. Then the supporting reasoning.

## Consequences
Positive, negative, and neutral effects. What becomes easier? What becomes
harder? What follow-up work does this imply?
```

The **MADR** template [14] (Markdown Architectural Decision Records) extends
this with explicit *Considered options* and *Pros and cons of the options*
sections; use it when the decision involved a real shortlist worth
recording.

Number ADRs sequentially and never reuse a number. Index them in
`docs/adr/README.md` with date, status, and one-line summary.

### 6.2 The C4 model — for system shape

C4 [15] gives four zoom levels: **System Context → Container → Component →
Code**. *"You don't need to use all 4 levels of diagram; only those that
add value."* [15] Most projects get away with **Context** and **Container**
diagrams, refreshed once or twice a year. Components and Code diagrams pay
off only when the system is large enough that someone could get lost.

```mermaid
C4Context
    title System Context — WordSmith
    Person(gm, "Game Master", "Runs the campaign")
    Person(player, "Player", "Plays a character")
    System(ws, "WordSmith", "TTRPG companion app")
    System_Ext(db, "PostgreSQL", "Primary data store")
    System_Ext(smtp, "SMTP server", "Outgoing verification & reset email")
    Rel(gm, ws, "Manages party, NPCs")
    Rel(player, ws, "Manages character")
    Rel(ws, db, "Reads/writes domain state")
    Rel(ws, smtp, "Sends transactional email")
```

For deeper architectural docs, **arc42** [16] offers a 12-section template.
For most projects, treat arc42 as a menu, not a checklist; the high-yield
sections are *Context & Scope*, *Solution Strategy*, *Building Block View*,
*Runtime View*, *Architectural Decisions*, *Risks & Technical Debt*, and
*Glossary*.

### 6.3 What goes where

A common mistake is putting architecture content in three places. The
boundary that works:

- **`README.md`**: one paragraph and a link to `docs/explanation/architecture.md`.
- **`docs/explanation/architecture.md`**: prose narrative + C4 Context and
  Container diagrams. Updated on major changes.
- **`docs/adr/`**: one ADR per significant decision. Append-only.

Reference docs in `docs/reference/` describe the *current* shape of
configs, APIs, and data models. They never explain *why*.

## 7. The AI-context layer

Documentation is read by both humans and AI agents, but agents need a
distinct surface optimized for their access pattern: short, operational,
and at a predictable location.

### 7.1 `AGENTS.md`

`AGENTS.md` [17] has become the cross-tool de-facto standard in 2026
because it is *"just standard Markdown"* [17] and works across Cursor,
Aider, GitHub Copilot agents, and (by import) Claude Code [2]. It
complements `README.md` rather than replacing it.

Place it at the repo root. Keep it under ~200 lines (Anthropic's explicit
recommendation for `CLAUDE.md` [2], and a useful ceiling here). Include:

- Project overview in one paragraph.
- Setup, build, test, lint, typecheck commands — verbatim, runnable.
- Code style and architectural constraints **specific to this repo**.
- PR/commit conventions.
- *"Definition of done"* — the validation steps an agent must pass before
  reporting completion.
- Known gotchas (env vars, command order, flaky tests, generated files).
- Pointers into `docs/` for deeper context.

For monorepos, add nested `AGENTS.md` files in subprojects; nearest-file
precedence applies [17].

**Path-scoped instructions** (e.g.
`.github/instructions/*.instructions.md` with `applyTo` frontmatter [1],
or `.claude/rules/*.md` with `paths` [2]) handle rules that apply only to
a subtree. GitHub, Anthropic, Cursor, and Aider all converge on the same
split: a small always-on file plus path-scoped rules [1][2][3][4].

### 7.2 `llms.txt`

`llms.txt` [18] is a curated link-list markdown file at a predictable URL
(`/llms.txt` for websites; `docs/llms.txt` works for repos rendered as
sites). It points an LLM at the highest-signal pages of your docs, ordered
by importance, with optional sections for skippable context. The format is
a strict markdown structure: H1 title, blockquote summary, then H2
sections of link lists.

```markdown
# WordSmith

> A TTRPG companion web app: character/party management with cloud save.

## Docs
- [Getting started](tutorials/getting-started.md): from clone to running app.
- [Architecture](explanation/architecture.md): C4 context + container diagrams.
- [Configuration reference](reference/configuration.md): every env var and flag.

## Optional
- [Threat model](explanation/threat-model.md): security assumptions and mitigations.
- [Combat simulator](explanation/combat-sim.md): how the calibration script works.
```

If your project ships a docs site, publish `llms.txt` at its root. If not,
a single curated `docs/llms.txt` is still useful as a hand-built index for
agents that read it and as a planning artifact for the docs team.

## 8. Maintenance and lifecycle

Documentation that is not maintained is worse than missing — it actively
misleads. Two practices keep `docs/` honest at scale.

### 8.1 Owners and freshness metadata

Every page declares an `owners` field and a `last_updated` field in
frontmatter. CI can flag any page where `last_updated` is older than a
threshold (e.g. 12 months) for review. Pages without an owner are by
definition orphaned and should be archived.

### 8.2 Deprecation and archival

When a page no longer reflects reality:

1. Set `status: deprecated` in frontmatter.
2. Add a callout at the top pointing to the replacement page.
3. After one or two release cycles, move the file to `docs/archive/` —
   do not delete it. Old links and AI-cached references should resolve
   somewhere, even if that somewhere is a tombstone.

```markdown
> [!WARNING]
> This page documents the v2 deploy flow and is **deprecated** as of 2026-04.
> See [docs/how-to/deploy-to-production.md](../how-to/deploy-to-production.md)
> for the current procedure.
```

### 8.3 Treat docs changes like code changes

Docs PRs follow the same review and CI gates as code: link-checking,
markdown linting, and (where the toolchain supports it) Mermaid
syntax-checking and Vale-style prose linting [19]. The lowest-overhead
gate that pays back immediately is a **link checker** in CI; broken links
are the leading indicator of doc rot.

## 9. Anti-patterns checklist

Reach for this list during doc review.

- [ ] `README.md` that tries to be tutorial, reference, architecture, and FAQ
      all at once.
- [ ] A `docs/` folder with no clear top-level structure (everything in one
      flat directory, or a `misc/` bucket).
- [ ] Pages over ~1500 words doing more than one job.
- [ ] Pages without frontmatter, owners, or `last_updated`.
- [ ] Mixed Diátaxis modes in the same page (tutorial drifting into
      reference, reference drifting into explanation).
- [ ] Architecture diagrams stored only as PNG / PDF.
- [ ] Diagrams that have not been updated since the last refactor.
- [ ] ADRs edited in place after acceptance — history lost.
- [ ] ADRs without a `status` field or links to superseding decisions.
- [ ] Multiple terms for the same concept across pages
      (*user / account / member / principal*).
- [ ] *"See above"* / *"see below"* / *"recently"* / *"new"* — relative
      and time-bound language that rots.
- [ ] Code blocks without a language tag.
- [ ] Examples that no longer run because the surrounding API changed.
- [ ] Deleting deprecated pages instead of moving them to `docs/archive/`.
- [ ] Putting AI-agent instructions in `README.md` instead of `AGENTS.md`.
- [ ] `AGENTS.md` over ~200 lines or full of generic style-guide prose.
- [ ] No link-check or markdown-lint in CI.

## 10. Minimum viable doc set

If you are starting from zero, ship these and stop. Everything else is a
refinement, not a foundation.

1. **`README.md`** — five sections, scannable in under a minute: what it
   is, stack, how to run it, where the code lives, where to read more.
2. **`AGENTS.md`** — under ~200 lines, runnable commands, repo-specific
   conventions, definition of done.
3. **`LICENSE`**.
4. **`CONTRIBUTING.md`** — only if outside contributors are expected.
5. **`docs/index.md`** — landing page with a one-paragraph overview and a
   map of `docs/`.
6. **`docs/tutorials/getting-started.md`** — clone-to-running in one
   sitting.
7. **`docs/reference/configuration.md`** — every env var and flag, with
   defaults.
8. **`docs/explanation/architecture.md`** — one C4 Context diagram, one
   Container diagram, three or four paragraphs of prose.
9. **`docs/adr/0001-record-architecture-decisions.md`** — the meta-ADR
   that says *"we keep ADRs here"*. Write subsequent ADRs only when needed.
10. **`docs/reference/glossary.md`** — every domain term, defined once.

Add path-scoped instruction files (`.github/instructions/`,
`.claude/rules/`) only when `AGENTS.md` starts to exceed ~200 lines or the
repo becomes polyglot/monorepo-shaped.

## References

1. GitHub. *About customizing GitHub Copilot Chat responses* and
   *Adding repository custom instructions for GitHub Copilot.*
   <https://docs.github.com/en/copilot/customizing-copilot/about-customizing-github-copilot-chat-responses> ·
   <https://docs.github.com/en/copilot/customizing-copilot/adding-repository-custom-instructions-for-github-copilot>
2. Anthropic. *Claude Code: Memory* and *Best practices.*
   <https://code.claude.com/docs/en/memory> ·
   <https://code.claude.com/docs/en/best-practices>
3. Cursor. *Rules.* <https://cursor.com/docs/rules>
4. Aider. *Specifying coding conventions.*
   <https://aider.chat/docs/usage/conventions.html>
5. Daniele Procida. *Diátaxis — A systematic framework for technical
   documentation.* <https://diataxis.fr/>
6. Docusaurus / MkDocs Material / Astro Starlight. Frontmatter conventions.
   <https://docusaurus.io/docs/markdown-features#front-matter> ·
   <https://squidfunk.github.io/mkdocs-material/reference/#metadata> ·
   <https://starlight.astro.build/reference/frontmatter/>
7. Pinecone. *Chunking strategies for LLM applications.*
   <https://www.pinecone.io/learn/chunking-strategies/>
8. Nielsen Norman Group. *Inverted Pyramid: Writing for Comprehension.*
   <https://www.nngroup.com/articles/inverted-pyramid/>
9. Stripe. *API Reference.* <https://docs.stripe.com/api>
10. Write the Docs. *Style guide on consistency and terminology.*
    <https://www.writethedocs.org/guide/writing/style-guides/>
11. GitHub. *Basic writing and formatting syntax — Alerts.*
    <https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#alerts>
12. Mermaid. *About Mermaid.* <https://mermaid.js.org/intro/>
13. Michael Nygard. *Documenting Architecture Decisions* (2011) and
    *Architecture Decision Records.* <https://adr.github.io/>
14. MADR. *Markdown Architectural Decision Records.* <https://adr.github.io/madr/>
15. Simon Brown. *The C4 model for visualising software architecture.*
    <https://c4model.com/>
16. arc42. *arc42 — Template for software architecture documentation.*
    <https://arc42.org/>
17. AGENTS.md. *AGENTS.md — A README for agents.* <https://agents.md/>
18. Jeremy Howard et al. *llms.txt — proposal for an LLM-friendly site
    index.* <https://llmstxt.org/>
19. Vale. *A syntax-aware linter for prose.* <https://vale.sh/>
20. GitHub. *About READMEs* and *Make a README.*
    <https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes> ·
    <https://www.makeareadme.com/>
21. Keep a Changelog. <https://keepachangelog.com/>
