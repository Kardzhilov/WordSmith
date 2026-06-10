---
description: "Use when writing or reviewing TypeScript in WordSmith. Covers strict typing, shared contracts, imports, and monorepo build expectations."
applyTo: "**/*.ts, **/*.tsx"
---
# TypeScript Standards

- Keep TypeScript strict. Do not introduce `any`; prefer explicit domain types, discriminated unions, and `unknown` with narrowing when input is not trusted.
- Reuse shared types from `packages/shared/src/apiContracts.ts` for backend/frontend API boundaries. Update shared contracts when routes, request bodies, responses, or service clients change.
- Keep framework-free game rules in `packages/frontend/src/logic/`; avoid React, DOM, or MUI imports there.
- Prefer small pure functions for calculations, parsing, validation, and transformations.
- Avoid widening literals unintentionally. Use `as const`, `satisfies`, and narrow helper types where they clarify intent.
- Do not leave dead exports, unused imports, `console.log`, or test-only production code.
- For package-crossing changes, verify the build path: shared first, then backend, then frontend via `npm run build`.
