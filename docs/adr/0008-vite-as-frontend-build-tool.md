---
title: 0008 — Vite as the frontend build tool
status: accepted
date: 2026-06-10
deciders: [wordsmith-maintainers]
---

# 0008 — Vite as the frontend build tool

## Context

Pre-2026 the SPA was a Create React App project. CRA was deprecated and increasingly mismatched with current React (19), TypeScript (5+), and ESLint (9) majors. We needed a build tool that:

- Runs an HMR dev server fast enough to iterate on UI changes without thinking about it.
- Has good first-class TypeScript support (no extra plugin chains).
- Supports environment variables via the `import.meta.env.*` API used widely in modern React.
- Has a healthy ecosystem of plugins (PWA, static copy, React fast-refresh).

Candidates considered: Vite, Next.js (overkill for an SPA without SSR needs), Webpack (more work than Vite for the same result), Rsbuild / Turbopack (newer, less mature ecosystem).

## Decision

**We will use Vite 8 for the frontend dev server and production build.** Plugins in use:

- `@vitejs/plugin-react` — JSX + React fast-refresh.
- `vite-plugin-pwa` — service worker for offline cache.
- `vite-plugin-static-copy` — copies generated bestiary / rules markdown into the build output.

Dev server runs on port 5173 by default. The `/api/*` proxy target is configurable via `VITE_API_PROXY_TARGET` (default `http://localhost:3000`).

Production builds run the bestiary and rules generators first, then `tsc -b` for type-checking, then `vite build`. The order is encoded in `package.json`:

```text
generate-bestiary && generate-rules && tsc -b && vite build
```

### Workbox security override

The root [package.json](../../package.json) overrides `workbox-build@7.4.1` to
use `glob@14.0.6`, fixing Glob's cancellation and ignore-pattern bypasses without
upgrading the PWA plugin. The lockfile also resolves a patched Minimatch version. Workbox still
declares Glob 11, so this is an intentional cross-major override: retain build,
precache asset-coverage and production-browser checks when updating it. Remove
the override once Workbox natively selects a patched Glob release.

## Consequences

**Positive**

- Sub-second HMR on most file changes.
- Native ESM dev pipeline; no bundler step until production.
- First-class TypeScript and JSX without a Babel chain.
- `import.meta.env.VITE_*` is the standard env-var surface.

**Negative**

- Plugin compatibility with the React 19 line lags slightly behind Vite's release cadence; we pin majors after smoke-testing.
- A few CommonJS-only libraries need explicit interop config; rarely encountered.

**Neutral**

- The static markdown produced by `generateBestiary.cjs` and the rules generators is copied into the SPA bundle, not loaded from the backend. See [bestiary generation](../explanation/bestiary-generation.md) and [ADR 0011](0011-static-monster-data-with-build-time-bestiary.md).
