---
title: 0001 — Record architecture decisions
status: accepted
date: 2026-06-10
deciders: [wordsmith-maintainers]
---

# 0001 — Record architecture decisions

## Context

WordSmith has accumulated a number of architecturally significant choices (monorepo layout, native auth, JWT rotation strategy, MUI as the component library, Vite as the build tool, hand-authored monster data, config-driven threat math, etc.). These choices are scattered across `README.md`, `Maintenance.md`, code comments, and tribal knowledge. New contributors and AI agents have no single place to find *why* a given direction was taken, and reversing a decision later carries no audit trail.

## Decision

We will keep an append-only log of Architecture Decision Records (ADRs) in `docs/adr/`, one decision per file, following the Nygard template (Title · Status · Context · Decision · Consequences). ADRs are numbered sequentially and never renumbered.

Filename format: `docs/adr/NNNN-short-kebab-title.md` where `NNNN` is a zero-padded sequence number.

Each ADR carries YAML frontmatter:

```yaml
---
title: NNNN — Short imperative title
status: proposed | accepted | superseded by ADR-XXXX | deprecated
date: YYYY-MM-DD
deciders: [name-or-team, …]
---
```

Status transitions:

- `proposed` → `accepted` when the decision lands.
- `accepted` → `superseded by ADR-XXXX` when a later ADR replaces it. The superseded file is **never edited beyond updating its `status` field**; the new context lives in the superseding ADR.
- `accepted` → `deprecated` when the decision is no longer in force but no replacement exists.

When to write an ADR:

- The decision is hard to reverse (framework, persistence boundary, API contract, auth model).
- It crosses team boundaries or affects non-functional requirements (security, performance, accessibility).
- Someone is plausibly going to ask *"why did we do this?"* in 3–12 months.

When **not** to write an ADR: routine refactors, naming choices, single-file implementation details, anything that can be reversed in a single PR with no migration cost.

The index lives in [adr/README.md](README.md) with date, status, and a one-line summary per entry. The index is the only file in `docs/adr/` that is updated when new ADRs land.

## Consequences

**Positive**

- Architectural rationale is discoverable by both humans and AI agents in a predictable place.
- Decision history is preserved across team turnover.
- Reviewers can challenge new ADRs against the existing log instead of relitigating implicit assumptions.

**Negative**

- Adds documentation overhead to architecturally significant PRs.
- The ADR log itself can rot if maintenance is skipped; the `last_updated` field on the index helps but does not eliminate this.

**Neutral**

- ADRs do not replace `docs/explanation/` pages — explanation pages describe how things work *now*, ADRs record *why* a particular choice was made.
- The first wave of ADRs (0002–0013) records decisions that pre-date this log; they are marked `accepted` with the original decision date where known and the ADR creation date otherwise.
