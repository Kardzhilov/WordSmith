---
title: Write an end-to-end test
summary: Add a Playwright test that exercises the SPA + backend together, using the existing test-user helpers.
mode: how-to
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Write an end-to-end test

## Before you start

- The dev environment is configured (Postgres up, env set).
- Playwright is installed (`npm install` did this).

Playwright's config in [`packages/frontend/playwright.config.ts`](../../packages/frontend/playwright.config.ts) starts both the frontend and the backend dev servers before tests run, so you don't need to start them manually.

The default config may reuse servers already running on ports `5173` and `3000` for day-to-day development. For release-style validation where Playwright must launch its own frontend and backend with the test email-verification settings, stop existing servers first and run the clean config:

```bash
npm -w @wordsmith/frontend run test:e2e:clean
```

## 1. Pick a spec file or create one

Tests live under [`packages/frontend/tests/e2e/`](../../packages/frontend/tests/e2e/). Group related tests in one file; small unrelated tests can have their own files. File names use the convention `<feature>.spec.ts`.

## 2. Use the test-user helpers

The e2e suite has helpers for creating, verifying, signing in, and deleting throwaway test users so each test is independent. Look at any existing spec for the pattern; the canonical seed password is `e2e-test-password-1234` (per the [makefile](../../makefile)).

```ts
import { test, expect } from '@playwright/test';
import { createTestUser, deleteTestUser } from './helpers/users';

test('My feature works', async ({ page }) => {
  const user = await createTestUser();
  try {
    await page.goto('/account/login');
    await page.getByLabel('Email').fill(user.email);
    await page.getByLabel('Password').fill(user.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('heading', { name: 'My feature' })).toBeVisible();

    // ... do the thing ...
  } finally {
    await deleteTestUser(user);
  }
});
```

If `createTestUser` / `deleteTestUser` aren't there yet for your scenario, copy the closest existing helper and adapt it. Don't reach into Prisma from the test — go through the public API.

## 3. Prefer role-based selectors

```ts
page.getByRole('button', { name: 'Save' })
page.getByLabel('Email')
page.getByText('My character')
```

CSS selectors and `data-testid` work but should be a last resort. Role-based queries assert accessibility while they assert behaviour.

## 4. Make tests independent

Each test creates its own user (or pulls one from a shared pool) and tears down after. Never assume a fixture exists from a previous test or run.

## 5. Run locally

```bash
npm -w @wordsmith/frontend run test
npm -w @wordsmith/frontend run test:e2e:clean  # no server reuse; use for full-suite signoff
# or
npm -w @wordsmith/frontend run test:ui   # interactive Playwright UI
npm -w @wordsmith/frontend run test:debug  # paused, single test
```

A failing test drops a trace into `test-results/` for inspection (`playwright show-trace test-results/.../trace.zip`).

## 6. Don't commit `test-results/`

It's git-ignored, but double-check before pushing. Trace files are large.

## 7. Wait for things the right way

- **Bad**: `await page.waitForTimeout(2000);` — flaky on slow machines.
- **Good**: `await expect(page.getByRole('alert')).toBeVisible();` — waits with the right semantics, fails fast.

Playwright auto-waits on most actions; explicit `expect(...).toBeVisible()` covers the gap.

## See also

- [packages/frontend/tests/e2e/](../../packages/frontend/tests/e2e/) — existing specs.
- [playwright.config.ts](../../packages/frontend/playwright.config.ts).
- [.github/instructions/testing.instructions.md](../../.github/instructions/testing.instructions.md).
- [How-to: write a backend integration test](write-a-backend-integration-test.md).
- [ADR 0009](../adr/0009-playwright-for-e2e-vitest-for-backend.md).
