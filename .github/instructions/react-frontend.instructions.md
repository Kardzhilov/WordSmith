---
description: "Use when editing the React frontend, UI components, routes, hooks, services, Playwright-facing flows, or MUI styling."
applyTo: "packages/frontend/src/**/*.ts, packages/frontend/src/**/*.tsx, packages/frontend/tests/**/*.ts"
---
# React Frontend Standards

- Use React functional components and hooks only. Do not add class components.
- Use MUI `sx` or CSS Modules for styling. Inline styles are only for genuinely dynamic values.
- Data-fetching UI must explicitly handle loading, error, empty, and success states.
- Interactive controls must be keyboard accessible, semantically labelled, and usable with assistive technology.
- Use React Router v7 patterns already present in the app; prefer `<Link>` for navigation and `useNavigate` for imperative transitions.
- Keep components domain-oriented and small. Move reusable stateful behavior to `packages/frontend/src/hooks/` and reusable API calls to `packages/frontend/src/services/`.
- Do not hardcode threat math or rules data. Use `packages/frontend/src/data/threatConfig.json`, generated data, and pure logic helpers.
- UI changes require visual inspection in the browser and relevant Playwright coverage when user flows change.
