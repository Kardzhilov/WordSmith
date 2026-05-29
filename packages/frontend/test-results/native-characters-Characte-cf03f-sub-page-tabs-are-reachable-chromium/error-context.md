# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: native/characters.spec.ts >> Characters — sub-page navigation >> with a character present, sub-page tabs are reachable
- Location: tests/e2e/native/characters.spec.ts:69:3

# Error details

```
TimeoutError: page.waitForURL: Timeout 10000ms exceeded.
=========================== logs ===========================
waiting for navigation until "load"
  navigated to "http://localhost:5173/characters"
  navigated to "http://localhost:5173/characters"
  navigated to "http://localhost:5173/characters"
============================================================
```

# Test source

```ts
  1  | import { test as base, expect, type Page } from '@playwright/test';
  2  | import {
  3  |   createTestUser,
  4  |   deleteTestUser,
  5  |   type TestUser,
  6  | } from './testUser';
  7  | import { disconnectPrisma } from './prismaTestHelper';
  8  | 
  9  | interface Fixtures {
  10 |   /** A freshly-registered, email-verified throwaway user. Deleted after the test. */
  11 |   account: TestUser;
  12 |   /** A page already signed in via the native login flow. */
  13 |   signedInPage: Page;
  14 | }
  15 | 
  16 | export const test = base.extend<Fixtures>({
  17 |   account: async ({}, use) => {
  18 |     const user = await createTestUser();
  19 |     try {
  20 |       await use(user);
  21 |     } finally {
  22 |       await deleteTestUser(user);
  23 |     }
  24 |   },
  25 | 
  26 |   signedInPage: async ({ page, account }, use) => {
  27 |     await signInViaUi(page, account);
  28 |     await use(page);
  29 |   },
  30 | });
  31 | 
  32 | /**
  33 |  * Fill and submit the native login form. Leaves the page on /account on success.
  34 |  */
  35 | export async function signInViaUi(page: Page, user: TestUser): Promise<void> {
  36 |   await page.goto('/account/login');
  37 |   await page.getByLabel(/email/i).fill(user.email);
  38 |   await page.getByLabel(/password/i).fill(user.password);
  39 |   await page.getByRole('button', { name: /^sign in$/i }).click();
> 40 |   await page.waitForURL(/\/account$/, { timeout: 10000 });
     |              ^ TimeoutError: page.waitForURL: Timeout 10000ms exceeded.
  41 | }
  42 | 
  43 | export { expect };
  44 | 
  45 | // Tear down the shared Prisma client when the worker exits.
  46 | test.afterAll(async () => {
  47 |   await disconnectPrisma();
  48 | });
  49 | 
```