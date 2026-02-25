---
mode: agent
model: Claude Sonnet 4
tools: ["codebase", "search", "edit/editFiles"]
description: "Create a new React component following WordSmith conventions"
---

# Create React Component

Generate a new React component for the WordSmith project.

Ask for the following if not provided:
- Component name (PascalCase)
- Domain/folder it belongs to (e.g., `CharacterComponents`, `GameMasterComponents`, `common`)
- What the component does
- Key props required

## Requirements

- Use a functional component with TypeScript
- Define a `Props` interface for all inputs
- Use MUI components and the `sx` prop for styling; use CSS Modules for larger style needs
- Handle loading, error, and empty states if the component fetches or displays data
- Include `aria-label` or labels on all interactive elements
- Place the file in `src/components/<Domain>/ComponentName.tsx`
- Follow the patterns established in `#codebase` — check existing components for style and structure references

Apply guidelines from:
- [React guidelines](../instructions/react.instructions.md)
- [TypeScript guidelines](../instructions/typescript.instructions.md)
