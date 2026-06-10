# WordSmith Copilot Customization

WordSmith uses repository-scoped Copilot customizations under `.github/` to support a human-led specialist workflow. The goal is a practical swarm: focused agents, small handoffs, local evidence, and explicit quality gates.

## Layout

```text
.github/
  agents/        Custom agents for workflow roles
  instructions/  Path-scoped rules loaded for matching files
  prompts/       Slash-command task starters
  skills/        Folder-based workflow skills with SKILL.md
  workflows/     GitHub Actions automation
AI_Notes/        Local generated notes, ignored by git
```

## Main Workflow

For feature and bug work, use this path unless the task is trivial:

1. Swarm Coordinator routes the request.
2. Planner creates an implementation-ready plan.
3. Research Analyst, Architect, or Security Reviewer investigate when needed.
4. Implementer uses TDD and records evidence.
5. Code Reviewer reviews the diff and TDD evidence.
6. Test Engineer validates coverage and commands.
7. Playwright E2E validates UI flows when affected.
8. Documentation Maintainer checks docs impact.
9. Performance Optimizer joins only for measured performance work.

Dependabot updates use Dependabot Verifier first, with handoffs to Test Engineer, Security Reviewer, Documentation Maintainer, or Implementer as needed.

## AI_Notes

`AI_Notes/` is root-level local scratch space and is ignored by git. Agents use it for task notes, decisions, handoffs, and verification evidence. Reusable templates live in `.github/skills/ai-notes-workflow/assets/` so the working notes themselves never need to be committed.

Recommended subdirectories:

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

## TDD Policy

Code behavior changes require TDD:

1. Write or update a failing test.
2. Verify the failure is expected.
3. Implement the smallest change.
4. Verify the test passes.
5. Run affected tests, lint, and build.

Docs-only and customization-only changes do not need a red test, but they still need structural validation.

## Discovery And Troubleshooting

- Agents must live in `.github/agents/*.agent.md`.
- Prompts must live in `.github/prompts/*.prompt.md`.
- Instructions must live in `.github/instructions/*.instructions.md`.
- Skills must live in `.github/skills/<name>/SKILL.md`, and the `name` field must match the folder.
- Descriptions should be keyword-rich because discovery depends on them.
- Avoid broad `applyTo: "**"` unless an instruction truly applies to every edit.
- In VS Code, use the Agents dropdown and slash-command picker to confirm discovery.
- Use Chat Debug View or customization diagnostics when an agent, prompt, instruction, or skill is not loading.

## Quality Gates

Before work is complete:

- `npm run lint`
- `npm run build`
- affected backend tests with `npm -w @wordsmith/backend run test`
- affected frontend e2e tests with `npm -w @wordsmith/frontend run test`
- visual inspection for UI changes
- docs/security/performance checks when relevant
