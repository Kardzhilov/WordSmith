---
description: "Use when agents coordinate multi-step work, create handoffs, record decisions, track verification evidence, or resume work through AI_Notes."
applyTo: ".github/agents/**/*.agent.md, .github/prompts/**/*.prompt.md, .github/skills/**/SKILL.md, AGENTS.md"
---
# AI Notes Workflow

- Use root `AI_Notes/` for local task notes, handoffs, findings, decisions, and verification evidence. The directory is intentionally ignored by git.
- Do not place reusable templates in `AI_Notes/`; keep tracked templates under `.github/skills/ai-notes-workflow/assets/`.
- Create only the subdirectories needed for the active task.
- Every multi-step task note should include task ID, source request, owner agent, status, summary, decisions, assumptions, open questions, files touched, commands run, verification evidence, handoff target, and next action.
- Agents must not mark another role's gate complete. Implementer does not approve QA, QA does not approve docs, and reviewers do not silently fix implementation issues.
- Handoffs should be explicit: current state, evidence, unresolved risks, requested next agent, and success criteria.
