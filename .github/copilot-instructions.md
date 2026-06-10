# WordSmith Copilot Baseline

WordSmith is a TTRPG companion monorepo: React 19 + TypeScript + Vite + MUI frontend, Express + Prisma + PostgreSQL backend, and shared TypeScript contracts. Repository-specific custom agents, prompts, skills, and path-scoped instructions live under `.github/`.

## Core Standards

- Use strict TypeScript across all packages; do not introduce `any`.
- Use React functional components and hooks only.
- Keep game-rules logic in `packages/frontend/src/logic/` framework-free and testable.
- Keep API contracts in `packages/shared/src/apiContracts.ts` synchronized with backend routes and frontend services.
- Do not hardcode threat math; use `packages/frontend/src/data/threatConfig.json` and related data paths.
- Handle loading, error, and empty states explicitly in data-fetching UI.
- Preserve accessibility: keyboard-accessible controls, semantic labels, and appropriate ARIA.
- Never leave `console.log`, secrets, or test-only production APIs behind.

## Workflow

- Use the specialized agents in `.github/agents/` for multi-step work. Prefer the coordinator or planner for ambiguous feature, bug, dependency, docs, or optimization requests.
- Use `AI_Notes/` for local agent work products, handoffs, decisions, and verification evidence. This directory is ignored and must not be committed.
- Code changes require TDD: write or adjust a failing test first, verify the failure, implement the smallest fix, then verify green tests.
- Before calling work done, run `npm run lint` and `npm run build`. Run affected backend tests with `npm -w @wordsmith/backend run test`, frontend e2e tests with `npm -w @wordsmith/frontend run test`, and visual inspection for UI work when relevant.

## Instruction Precedence

- This file is the global baseline.
- Matching files in `.github/instructions/*.instructions.md` provide narrower rules and override this baseline for their scope.
- Skills in `.github/skills/<name>/SKILL.md` provide on-demand workflow procedures.
- Agent files in `.github/agents/*.agent.md` define role boundaries, allowed tools, and handoffs.