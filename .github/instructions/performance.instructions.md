<!-- Based on: https://github.com/github/awesome-copilot/blob/main/instructions/performance-optimization.instructions.md -->
---
applyTo: "src/**"
description: "Performance optimization guidelines for WordSmith"
---

# Performance Guidelines

Apply these performance standards throughout the `src/` directory.

## React Performance

- Use `React.lazy` and `Suspense` for route-level code splitting to reduce initial bundle size
- Use `React.memo` only when profiling confirms unnecessary re-renders — don't apply it everywhere
- Avoid creating new object/array literals in JSX props; memoize with `useMemo` only when expensive
- Prefer `useCallback` for event handlers passed as props to memoized child components
- Use `startTransition` for non-urgent state updates (e.g., filtering large lists)

## Bundle Size

- Import MUI components individually (e.g., `import Button from '@mui/material/Button'`) not barrel imports
- Import MUI icons individually (e.g., `import AddIcon from '@mui/icons-material/Add'`)
- Use dynamic `import()` for large or rarely-used modules
- Audit bundle size with Vite's `build` output and `rollup-plugin-visualizer` if needed

## Data & State

- Build game data (bestiary, species) at build time via `scripts/generateBestiary.cjs` — never at runtime
- Cache Google Drive API responses in `src/contexts/CacheContext.tsx` to avoid redundant network calls
- Debounce user input before triggering Drive sync operations
- Use pagination or virtual scrolling for large data sets (e.g., large bestiaries)

## Network

- Batch Google Drive operations where possible to reduce API quota usage
- Handle Drive API rate limiting (429 errors) with exponential backoff
- Use Vite's asset optimization for images and static files in the `public/` directory

## Vite Build

- Keep `vite.config.ts` lean; use Vite's built-in optimizations for CSS and JS
- Ensure `tsconfig.app.json` targets modern browsers to avoid unnecessary transpilation overhead
- Use Vite's `define` to tree-shake dev-only code in production builds
