---
mode: agent
model: Claude Sonnet 4
tools: ["codebase", "search", "edit/editFiles", "problems"]
description: "Refactor existing WordSmith code for clarity, performance, or new patterns"
---

# Refactor Code

Refactor the provided file(s) or functionality while preserving existing behavior.

Ask for the following if not provided:
- The file(s) or area to refactor
- The goal of the refactor (e.g., split a large component, extract a hook, improve type safety, fix performance)

## Approach

1. Read the target file(s) and understand the current behavior using `#codebase`
2. Identify and describe the specific issues to address before making changes
3. Make incremental, safe changes — one concern at a time
4. Preserve all existing functionality; do not change behavior as part of a refactor
5. Update or add tests if the refactor changes component boundaries or hook signatures

## Common Refactor Goals

- **Extract custom hook** — Move stateful logic out of components into `src/hooks/`
- **Split large component** — Break a component that does too much into focused sub-components
- **Improve TypeScript** — Replace `any`, add missing types, centralize interfaces in `src/types/`
- **Improve MUI usage** — Replace inline styles or custom CSS with `sx` prop or CSS Modules
- **Performance** — Fix unnecessary re-renders, optimize imports, move computation to build time

Apply guidelines from:
- [React guidelines](../instructions/react.instructions.md)
- [TypeScript guidelines](../instructions/typescript.instructions.md)
- [Performance guidelines](../instructions/performance.instructions.md)
