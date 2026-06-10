---
applyTo: "src/**"
description: "Documentation standards for WordSmith"
---

# Documentation Guidelines

Apply these documentation standards throughout the `src/` directory.

## Code Comments

- Write comments that capture *why*, not *what* — the code explains what; comments explain intent
- Add JSDoc comments to all exported functions, hooks, and components with complex logic
- Include `@param` and `@returns` tags for non-obvious function signatures
- Document edge cases and non-obvious behavior (e.g., backend rate limits, refresh-token rotation rules)
- Remove stale or misleading comments during refactors

## Component Documentation

- Add a brief JSDoc comment above each component describing its purpose and key props
- Document the expected shape of complex prop types inline or in `src/types/`
- Note side effects in hooks (e.g., which backend endpoints a hook reads or writes)

## Game Logic

- All functions in `src/logic/` must have JSDoc comments explaining the game rule they implement
- Reference the relevant rule from the TTRPG system or `public/docs/` when applicable
- Document `src/data/threatConfig.json` entries if the threat math is non-obvious

## Project-Level Docs

- Keep `README.md` updated with setup instructions and environment variable requirements
- Maintain `public/docs/` as the player-facing rules reference; keep it in sync with `src/logic/`
- Use `refactoring-docs/` for architectural decision records and significant code change rationale

## Pull Requests

- PR titles should follow: `type(scope): brief description` (e.g., `feat(character): add species selector`)
- PR descriptions must include: what changed, why it changed, and how to test it
- Reference related issues or game rules when making game-logic changes
