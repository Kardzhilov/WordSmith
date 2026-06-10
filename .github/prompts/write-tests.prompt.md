---
mode: agent
model: Claude Sonnet 4
tools: ["codebase", "search", "edit/editFiles", "runCommands"]
description: "Write Playwright e2e tests for a WordSmith feature"
---

# Write Playwright Tests

Generate Playwright e2e tests for a WordSmith feature or page.

Ask for the following if not provided:
- The feature or page to test
- Any specific user flows or edge cases to cover

## Requirements

- Use `import { test, expect } from '@playwright/test'`
- Group tests in `test.describe()` blocks
- Use `beforeEach` for shared navigation/setup
- Use role-based locators: `getByRole`, `getByLabel`, `getByText`
- Use `test.step()` to group multi-step interactions
- Use Playwright's auto-retrying assertions (`await expect(locator).toHaveText()`)
- No hard-coded `waitForTimeout` calls
- Place test files in `tests/e2e/<feature>.spec.ts`
- For authenticated specs, sign in via the native email/password flow (or reuse a saved `storageState`)
- Cover: happy path, empty state, and at least one error/edge case

Apply guidelines from:
- [Testing guidelines](../instructions/testing.instructions.md)
