---
mode: agent
model: Claude Sonnet 4
tools: ["codebase", "search", "edit/editFiles"]
description: "Generate JSDoc documentation for WordSmith code"
---

# Generate Documentation

Add or improve documentation for the specified code.

Ask for the following if not provided:
- The file(s) or function(s) to document
- Whether to document the public API only or all functions

## Requirements

- Add JSDoc comments to all exported functions, hooks, and components
- Include `@param` and `@returns` tags for non-trivial signatures
- For game logic in `src/logic/`, reference the relevant rule from `public/docs/` if applicable
- Capture *why* and any non-obvious behavior in comments, not just *what*
- Remove stale or misleading comments while adding new ones
- For complex React components, document the component's purpose and key prop expectations

## Documentation Format

```ts
/**
 * Brief description of what this does.
 *
 * @param paramName - Description including units or valid range if applicable
 * @returns Description of return value
 * @remarks Any non-obvious behavior, edge cases, or rule references
 */
```

Apply guidelines from:
- [Documentation guidelines](../instructions/documentation.instructions.md)
