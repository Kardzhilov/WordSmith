import { test as base, expect, type Page } from '@playwright/test';
import {
  createTestUser,
  deleteTestUser,
  type TestUser,
} from './testUser';
import { disconnectPrisma } from './prismaTestHelper';

interface Fixtures {
  /** A freshly-registered, email-verified throwaway user. Deleted after the test. */
  account: TestUser;
  /** A page already signed in via the native login flow. */
  signedInPage: Page;
}

export const test = base.extend<Fixtures>({
  account: async ({}, use) => {
    const user = await createTestUser();
    try {
      await use(user);
    } finally {
      await deleteTestUser(user);
    }
  },

  signedInPage: async ({ page, account }, use) => {
    await signInViaUi(page, account);
    await use(page);
  },
});

/**
 * Fill and submit the native login form. Leaves the page on /account on
 * success (the app itself redirects to /characters by default; we navigate to
 * /account afterwards so the existing test contract holds).
 */
export async function signInViaUi(page: Page, user: TestUser): Promise<void> {
  // Pre-accept the cookie consent so the modal doesn't intercept clicks /
  // hide the page content during the test. Mirrors the production cookie
  // that `setCookieConsent(true)` writes.
  await page.context().addCookies([
    {
      name: 'wordsmith_cookie_consent',
      value: 'accepted',
      domain: 'localhost',
      path: '/',
    },
  ]);
  await page.goto('/account/login');
  await page.getByLabel(/email/i).fill(user.email);
  await page.getByLabel(/password/i).fill(user.password);
  await page.getByRole('button', { name: /^sign in$/i }).click();
  await page.waitForURL((url) => !/\/account\/login$/.test(url.pathname), { timeout: 10000 });
  await page.goto('/account');
  await page.waitForURL(/\/account$/, { timeout: 10000 });
}

export { expect };

// Tear down the shared Prisma client when the worker exits.
test.afterAll(async () => {
  await disconnectPrisma();
});
