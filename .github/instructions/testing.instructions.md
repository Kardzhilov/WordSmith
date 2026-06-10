<!-- Based on: https://github.com/github/awesome-copilot/blob/main/instructions/playwright-typescript.instructions.md -->
---
applyTo: "tests/**"
description: "Playwright e2e testing guidelines for WordSmith"
---

# Testing Guidelines

Apply these standards to all tests in the `tests/` directory.

## Framework & Tools

- Use Playwright for all e2e tests; configured via `playwright.config.ts`
- Run tests with `npm test`; use `npm run test:ui` for the interactive UI runner
- Test files live in `tests/e2e/` and follow the `<feature-or-page>.spec.ts` naming convention

## Test Structure

- Import from `@playwright/test`: `import { test, expect } from '@playwright/test'`
- Group related tests under `test.describe()` blocks
- Use `beforeEach` for shared setup (e.g., page navigation, auth state)
- Follow the naming convention: `Feature - Specific action or scenario`

## Locators & Assertions

- Prioritize user-facing locators: `getByRole`, `getByLabel`, `getByText`, `getByPlaceholder`
- Use `test.step()` to group multi-step interactions for readability and reporting
- Use Playwright's auto-retrying web-first assertions (e.g., `await expect(locator).toHaveText()`)
- Avoid hard-coded waits (`page.waitForTimeout`); rely on Playwright's built-in auto-waiting
- Use `toHaveURL` to verify navigation outcomes; `toHaveCount` for list assertions

## Authentication

- Frontend tests sign in via the native email/password flow; use a seeded test account or a registration helper in `beforeEach`
- Use Playwright's `storageState` to persist and reuse authenticated sessions across specs where possible
- Keep authentication-flow specs (register, verify, login, refresh, reset) separate from feature specs

## What to Test

- Critical user paths: character creation, party management, GM tools, auth flow
- Error states: network failures, backend 4xx/5xx responses, unauthenticated access
- Responsive layout breakpoints for key UI screens
- Keyboard navigation for primary interactive elements

## Quality Checklist

- All locators are specific and accessible
- Tests are grouped logically and named clearly
- Assertions reflect real user expectations
- No hard-coded waits or flaky timing dependencies
