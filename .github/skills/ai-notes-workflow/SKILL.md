---
name: ai-notes-workflow
description: "Use when coordinating multi-agent work, writing local task notes, creating handoffs, recording decisions, or preserving verification evidence in AI_Notes."
argument-hint: "Describe the task or handoff to record"
---
# AI Notes Workflow

Use this skill for multi-step work that needs inspectable local state. `AI_Notes/` is root-level, ignored by git, and reserved for generated agent work products.

## Directory Contract

Create only the subdirectories needed for the active task:

- `AI_Notes/intake/`
- `AI_Notes/research/`
- `AI_Notes/planning/`
- `AI_Notes/implementation/`
- `AI_Notes/code-review/`
- `AI_Notes/testing/`
- `AI_Notes/security/`
- `AI_Notes/performance/`
- `AI_Notes/docs/`
- `AI_Notes/dependabot/`
- `AI_Notes/retrospective/`
- `AI_Notes/archive/`

Do not store reusable templates in `AI_Notes/`. Use tracked templates in `./assets/task-note-template.md` and `./assets/handoff-template.md`.

## Task ID

Use `YYYYMMDD-short-slug` unless a previous note already established a task ID. Keep the same ID across planning, implementation, review, testing, and docs notes.

## Required Fields

Every task note should include:

- Task ID
- Source request
- Status
- Owner agent
- Summary
- Decisions
- Assumptions
- Open questions
- Files touched
- Commands run
- Verification evidence
- Handoff target
- Next action

## Workflow

1. Check whether an existing note already covers the task.
2. Create or update the role-appropriate note under `AI_Notes/<role>/`.
3. Record decisions when they affect code, tests, docs, security, performance, or release behavior.
4. Record verification evidence immediately after running commands.
5. For handoff, create a short handoff note with status, evidence, risks, and requested next role.
6. Do not mark another role's gate complete.

## Status Values

Use one of: `Proposed`, `In Progress`, `Blocked`, `Ready for Review`, `Returned`, `Approved`, `Complete`, `Deferred`.
