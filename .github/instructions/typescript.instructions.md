<!-- Based on: https://github.com/github/awesome-copilot/blob/main/instructions/typescript-5-es2022.instructions.md -->
---
applyTo: "**/*.ts,**/*.tsx"
description: "TypeScript development guidelines for WordSmith"
---

# TypeScript Guidelines

Apply these TypeScript standards to all `.ts` and `.tsx` files in the project.

## Core Principles

- Target TypeScript 5.x with strict mode enabled in `tsconfig.json`
- Prefer readable, explicit solutions over clever shortcuts
- Prioritize maintainability and clarity with short, focused functions

## Type System

- Avoid `any` (implicit or explicit); prefer `unknown` plus narrowing or specific type unions
- Use discriminated unions for state machines and variant types (e.g., character states, threat levels)
- Centralize shared contracts in `src/types/` rather than duplicating shapes across components
- Express intent with TypeScript utility types (`Readonly`, `Partial`, `Record`, `Pick`, `Omit`)
- Use `interface` for object shapes and `type` for unions, intersections, and aliases

## Naming & Style

- Use `PascalCase` for classes, interfaces, enums, and type aliases; `camelCase` for everything else
- Skip interface prefixes like `I`; rely on descriptive names (e.g., `Character`, not `ICharacter`)
- Name things for their domain meaning, not implementation (e.g., `ThreatLevel`, not `ThreatNumber`)

## Async & Error Handling

- Use `async/await`; wrap awaits in `try/catch` with structured errors
- Guard edge cases early to avoid deep nesting
- Surface user-facing errors via the repository's notification or modal patterns
- Apply retries and cancellation to Google Drive API calls

## Architecture

- Keep transport, domain, and presentation layers decoupled with clear interfaces
- Instantiate API clients (Google Drive, OAuth) outside hot paths and inject them for testability
- Never hardcode secrets or API keys; load from environment variables via Vite's `import.meta.env`

## Security

- Validate and sanitize external input before processing
- Encode untrusted content before rendering; leverage React's built-in escaping
- Keep secrets in `.env` files (never committed); use `VITE_` prefix for client-side variables

## Testing

- Add or update unit tests for all pure functions in `src/logic/` and `src/utils/`
- Expand Playwright e2e suites when behavior crosses component or service boundaries
- Avoid brittle timing assertions; prefer deterministic test setups
