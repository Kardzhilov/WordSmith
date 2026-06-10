---
description: "Use when creating or editing Copilot customization files, including agents, prompts, skills, and instructions."
applyTo: ".github/agents/**/*.agent.md, .github/prompts/**/*.prompt.md, .github/instructions/**/*.instructions.md, .github/skills/**/SKILL.md"
---
# Copilot Customization Standards

- Keep descriptions keyword-rich because discovery depends on them.
- Use kebab-case filenames. Agent files end in `.agent.md`, prompts in `.prompt.md`, instructions in `.instructions.md`, and skills use `.github/skills/<name>/SKILL.md`.
- Skill folder names must exactly match the `name` field in `SKILL.md`.
- Prefer narrow `applyTo` globs. Avoid `applyTo: "**"` unless the instruction must load for every file edit.
- Agents should have one clear role, minimal tools for that role, explicit boundaries, and concrete output expectations.
- Prompts should be single-purpose task starters; skills should hold repeatable multi-step procedures and assets.
- Handoffs should use `send: false` unless the next step is safe to auto-submit.
