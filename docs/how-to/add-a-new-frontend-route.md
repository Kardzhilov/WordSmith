---
title: Add a frontend route
summary: Add a new SPA route under packages/frontend, wire it into App.tsx, and decide whether it should be protected.
mode: how-to
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Add a frontend route

## Before you start

- Decide whether the route is public (anyone) or protected (signed-in users only).
- Pick a path. The SPA uses kebab-case under a top-level domain (e.g. `/game-master/encounter-builder`).

## 1. Create the page component

Put the component under [`packages/frontend/src/components/`](../../packages/frontend/src/components/) in the appropriate domain folder.

```tsx
// src/components/<Domain>/MyPage.tsx
import { Box, Typography } from '@mui/material';

export default function MyPage() {
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" component="h1">My page</Typography>
    </Box>
  );
}
```

Follow the [React instructions](../../.github/instructions/react.instructions.md): functional components only, MUI `sx` for styling, explicit ARIA where needed.

## 2. Wire the route in `App.tsx`

Edit [`packages/frontend/src/App.tsx`](../../packages/frontend/src/App.tsx).

Add a lazy import:

```tsx
const MyPage = lazy(() => import('./components/<Domain>/MyPage'));
```

Add the route inside `<Routes>` — wrap with `<ProtectedRoute>` if authentication is required:

```tsx
{/* Public */}
<Route path="/my-page" element={<MyPage />} />

{/* Protected */}
<Route path="/my-page" element={<ProtectedRoute element={<MyPage />} />} />
```

`<ProtectedRoute>` redirects unauthenticated users to `/account/login` with the original location in state so the SPA can return them after login.

## 3. Add to navigation (if user-facing)

If the route should appear in the navbar, edit the relevant items list in [`packages/frontend/src/components/common/NavBar`](../../packages/frontend/src/components/common/). The navbar respects the auth state and shows only what the current user can reach.

## 4. Lint, build, visually verify

```bash
npm -w @wordsmith/frontend run lint
npm -w @wordsmith/frontend run build
npm run dev
```

Open <http://localhost:5173/my-page> and confirm:

- The page renders without console errors.
- A signed-out user redirects to `/account/login` (for protected routes).
- The browser back-button returns the user to the previous page.
- The route is accessible via keyboard (`Tab` reaches every interactive element).

## 5. Add an e2e smoke test

The Playwright suite includes a "loads-without-errors" check for top-level routes. Mirror that pattern under [`packages/frontend/tests/e2e/`](../../packages/frontend/tests/e2e/). See [how-to: write an e2e test](write-an-e2e-test.md).

## Conventions

- **Routes are filenames in the URL.** Do not change a route path without a redirect — old links and bookmarks break.
- **Each route is one page.** Sub-tabs should use the existing `subpage` pattern (e.g. `/characters/party` is handled by `CharactersPage subpage="party"`), not a new route.
- **The dev `/test` route is host-gated** (`isDevHost()` in `App.tsx`). Anything experimental can live there during development.

## See also

- [packages/frontend/src/App.tsx](../../packages/frontend/src/App.tsx) — current route table.
- [.github/instructions/react.instructions.md](../../.github/instructions/react.instructions.md).
- [How-to: write an e2e test](write-an-e2e-test.md).
