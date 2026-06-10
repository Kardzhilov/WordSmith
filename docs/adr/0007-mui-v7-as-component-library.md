---
title: 0007 — MUI v7 as component library
status: accepted
date: 2026-06-10
deciders: [wordsmith-maintainers]
---

# 0007 — MUI v7 as component library

## Context

The SPA needs a comprehensive, accessible, themeable component library. Building a custom design system was out of scope — too much surface (forms, dialogs, tables, navigation, theming) for a hobby-scale project.

Options considered:

- **MUI (Material UI)** — the largest React component library; strong accessibility primitives; good theming; React 19 support.
- **Chakra UI / Mantine** — smaller, simpler theming; less coverage of complex widgets (data grid, charts) we use.
- **Headless (Radix, Headless UI) + Tailwind** — best a11y primitives, but ships no widgets; we'd write more bespoke code.
- **Ant Design** — opinionated visual identity that constrains theming.

MUI's `@mui/x-charts` package also covers the radar / line charts the character and party screens use, avoiding a second chart dependency.

## Decision

**We will use MUI v9 (`@mui/material`, `@mui/icons-material`, `@mui/system`, `@mui/x-charts`) plus `@emotion/react` and `@emotion/styled`.** Styling is done via MUI's `sx` prop or CSS Modules; inline styles are reserved for genuinely dynamic values. We will not mix in a competing component library.

We will keep MUI on its recommended majors; major upgrades are tracked in this ADR by superseding rather than in-place editing.

> The package versions in `packages/frontend/package.json` show `@mui/material` at `^9.0.0`. The original ADR title references the v7 line that preceded; the upgrade is captured by the current `package.json` rather than a separate ADR — the *decision* is "MUI as the component library", not the specific major.

## Consequences

**Positive**

- Comprehensive ready-made components — forms, dialogs, tabs, navigation, tables, charts.
- Accessibility primitives baked in (ARIA, keyboard navigation, focus management).
- One theming model across the app.
- React 19 compatibility on current versions.

**Negative**

- MUI's bundle is large; we mitigate with `vite-plugin-pwa` precaching and `Suspense`-gated lazy-loaded routes ([App.tsx](../../packages/frontend/src/App.tsx)).
- Component customisation occasionally requires nested `sx` props or `styled()` wrappers that are verbose.
- MUI's major-version cadence requires periodic upgrade work.

**Neutral**

- The custom theme honours the user's `UserPreferences` (light / dark / custom colours via `UserPreferencesContext`).
