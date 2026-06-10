<!-- Based on: https://github.com/github/awesome-copilot/blob/main/instructions/reactjs.instructions.md -->
---
applyTo: "**/*.tsx,**/*.jsx"
description: "React and MUI development guidelines for WordSmith"
---

# React & Material UI Guidelines

Apply these standards to all React components in the project.

## Component Architecture

- Use functional components with hooks exclusively — no class components
- Follow single responsibility principle: one concern per component
- Organize components under `src/components/` grouped by domain (e.g., `CharacterComponents/`, `GameMasterComponents/`)
- Separate stateful container logic from presentational rendering
- Extract reusable stateful logic into custom hooks in `src/hooks/`

## Props & TypeScript

- Define explicit TypeScript interfaces for all component props
- Prefer named exports over default exports for components
- Use React 19's `ref` as a direct prop — no need for `forwardRef`
- Use React 19's context rendering directly — no need for `Context.Provider` wrapper

## State Management

- Use `useState` for local component state; `useReducer` for complex local state
- Use `useContext` for shared app-wide state (auth, theme, active character)
- Do not store derived data in state; compute it from existing state during render
- Use `useOptimistic` for optimistic UI updates on async operations (e.g., backend saves)

## Hooks

- Follow the Rules of Hooks: call only at top level, only in React functions
- Always provide correct dependency arrays in `useEffect`, `useMemo`, and `useCallback`
- Implement cleanup functions in `useEffect` to prevent memory leaks (e.g., abort controllers for backend API calls)
- Use `useRef` for DOM access and mutable values that should not trigger re-renders

## Material UI Usage

- Use MUI's `sx` prop for component-level styling; use CSS Modules for larger style blocks
- Avoid inline style objects except for truly dynamic values
- Leverage MUI's theming system for consistent colors, spacing, and typography
- Use MUI's built-in accessibility props (`aria-label`, `role`) on interactive components
- Prefer MUI semantic components (`Button`, `TextField`, `Dialog`) over plain HTML elements

## Loading, Error & Empty States

- Handle loading, error, and empty states explicitly in every data-fetching path
- Show skeleton loaders or spinners during async operations (backend requests, auth)
- Display meaningful error messages; never silently swallow errors
- Provide empty state UI when lists or data are absent

## Performance

- Use `React.memo` only when profiling reveals unnecessary re-renders
- Use `React.lazy` and `Suspense` for route-based code splitting
- Avoid creating new object/array literals in JSX props to prevent unnecessary re-renders

## Accessibility

- Use semantic HTML elements (`<button>`, `<nav>`, `<main>`, `<section>`)
- All interactive elements must be keyboard-accessible
- Provide `aria-label` or visible labels for icon-only buttons and form controls
- Ensure sufficient color contrast ratios (WCAG 2.1 AA)
