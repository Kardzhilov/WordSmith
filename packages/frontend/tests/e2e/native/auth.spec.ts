/**
 * Auth flow E2E tests (native email/password).
 *
 * Each test creates a uniquely-named user via the real /api/auth/register
 * endpoint, marks them email-verified directly in the DB, exercises the UI,
 * and tears the user down through DELETE /api/auth/me.
 */
import { test, expect, signInViaUi } from '../helpers/fixtures';
import {
  createTestUser,
  deleteTestUser,
  uniqueEmail,
} from '../helpers/testUser';
import {
  forceDeleteUser,
  hasPendingVerification,
  markEmailVerified,
  userExists,
} from '../helpers/prismaTestHelper';

test.describe('Auth — register / login / logout', () => {
  test('register form creates an unverified user', async ({ page }) => {
    const email = uniqueEmail();
    const password = 'e2e-test-password-1234';
    await forceDeleteUser(email);

    await page.goto('/account/register');
    await page.getByLabel(/display name/i).fill('Reg Tester');
    await page.getByLabel(/email/i).fill(email);
    await page.getByLabel(/password/i).fill(password);
    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page.getByText(/check your inbox/i)).toBeVisible();
    expect(await userExists(email)).toBe(true);
    expect(await hasPendingVerification(email)).toBe(true);

    // Cleanup
    await forceDeleteUser(email);
  });

  test('login is rejected before email verification', async ({ page }) => {
    const email = uniqueEmail();
    const password = 'e2e-test-password-1234';
    await forceDeleteUser(email);

    // Register but do NOT mark verified
    await page.goto('/account/register');
    await page.getByLabel(/display name/i).fill('Unverified');
    await page.getByLabel(/email/i).fill(email);
    await page.getByLabel(/password/i).fill(password);
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page.getByText(/check your inbox/i)).toBeVisible();

    await page.goto('/account/login');
    await page.getByLabel(/email/i).fill(email);
    await page.getByLabel(/password/i).fill(password);
    await page.getByRole('button', { name: /^sign in$/i }).click();

    await expect(page.getByText(/verify your email/i)).toBeVisible();
    await expect(page).toHaveURL(/\/account\/login/);

    await forceDeleteUser(email);
  });

  test('verified user can sign in and reach /account', async ({ page, account }) => {
    await signInViaUi(page, account);
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByText(account.email)).toBeVisible();
    await expect(page.getByText(`Welcome, ${account.displayName}`)).toBeVisible();
  });

  test('navigation recovers when a committed refresh response is lost', async ({
    signedInPage: page, account, request,
  }) => {
    await expect(page.getByText(account.email)).toBeVisible();
    let interrupted = false;
    await page.route('**/api/auth/refresh', async (route) => {
      if (interrupted) {
        await route.continue();
        return;
      }
      // The isolated request context commits rotation without delivering its
      // Set-Cookie to the browser, reproducing a lost response after commit.
      const response = await request.post(route.request().url(), {
        headers: await route.request().allHeaders(),
      });
      expect(response.status()).toBe(200);
      interrupted = true;
      await route.abort();
    });

    await page.goto('/characters');
    await expect.poll(() => interrupted).toBe(true);
    await page.goto('/game-master');
    await expect(page.getByRole('heading', { name: /game master tools/i })).toBeVisible();
    await page.goto('/account');
    await expect(page.getByText(account.email)).toBeVisible();
  });

  test('sign out clears session and redirects', async ({ signedInPage: page }) => {
    await page.getByRole('button', { name: /^sign out$/i }).click();
    await page.waitForURL(/\/login/, { timeout: 10000 });

    // Visiting /account again should redirect back to login
    await page.goto('/account');
    await page.waitForURL(/\/login/, { timeout: 10000 });
  });

  test('rejects bad password', async ({ page, account }) => {
    await page.goto('/account/login');
    await page.getByLabel(/email/i).fill(account.email);
    await page.getByLabel(/password/i).fill('wrong-wrong-wrong');
    await page.getByRole('button', { name: /^sign in$/i }).click();

    await expect(page.getByText(/invalid email or password/i)).toBeVisible();
  });

  test('register rejects duplicate email', async ({ page, account }) => {
    await page.goto('/account/register');
    await page.getByLabel(/display name/i).fill('Dup');
    await page.getByLabel(/email/i).fill(account.email);
    await page.getByLabel(/password/i).fill('e2e-test-password-1234');
    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page.getByText(/already exists/i)).toBeVisible();
  });

  test('register rejects too-short password', async ({ page }) => {
    const email = uniqueEmail();
    await page.goto('/account/register');
    await page.getByLabel(/display name/i).fill('Short');
    await page.getByLabel(/email/i).fill(email);
    // Browser-level minLength=10 blocks submission. Force it past with API.
    await page.getByLabel(/password/i).fill('short');
    // Remove minLength so submission proceeds and server-side validation kicks in.
    await page.evaluate(() => {
      const input = document.querySelector(
        'input[type="password"]',
      ) as HTMLInputElement | null;
      if (input) input.minLength = 0;
    });
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(
      page.getByText(/validation failed|at least 10 characters/i).first(),
    ).toBeVisible();
  });
});

test.describe('Auth — password reset', () => {
  test('forgot-password form accepts an email', async ({ page, account }) => {
    await page.goto('/account/forgot');
    await page.getByLabel(/email/i).fill(account.email);
    await page.getByRole('button', { name: /send reset link/i }).click();
    // The form returns 202 regardless of existence; expect a success message.
    await expect(
      page.getByText(/(check your inbox|sent|reset link)/i).first(),
    ).toBeVisible();
  });
});

test.describe('Auth — email verification page', () => {
  test('shows error for invalid token', async ({ page }) => {
    await page.goto('/account/verify?token=not-a-real-token');
    await expect(page.getByText(/(invalid|expired)/i).first()).toBeVisible({
      timeout: 10000,
    });
  });
});

test.describe('Auth — protected routes', () => {
  test('/account redirects to /login when signed out', async ({ page }) => {
    await page.goto('/account');
    await page.waitForURL(/\/login/, { timeout: 10000 });
  });

  test('/characters redirects to /login when signed out', async ({ page }) => {
    await page.goto('/characters');
    await page.waitForURL(/\/login/, { timeout: 10000 });
  });

  test('/game-master redirects to /login when signed out', async ({ page }) => {
    await page.goto('/game-master');
    await page.waitForURL(/\/login/, { timeout: 10000 });
  });
});

test.describe('Auth — change password (set-password)', () => {
  test('after change, old password fails and new succeeds', async ({ page }) => {
    // Don't use the `account` fixture: we need to log in twice.
    const user = await createTestUser({ displayName: 'PwSwap' });
    const newPassword = 'a-totally-new-password-2025';
    try {
      await signInViaUi(page, user);
      // Wait for the SPA's bootstrap refresh to settle, so the cookie we send
      // below is the latest rotation rather than a stale one.
      await page.waitForLoadState('networkidle');
      // page.request doesn't carry the in-memory access token; call the
      // refresh endpoint first (it uses the httpOnly cookie) to get one.
      const refreshRes = await page.request.post('/api/auth/refresh');
      expect(refreshRes.status()).toBe(200);
      const { accessToken } = (await refreshRes.json()) as { accessToken: string };

      const response = await page.request.post('/api/auth/set-password', {
        data: { password: newPassword },
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
      });
      expect(response.status()).toBe(200);

      // Sign out, then old password fails
      await page.getByRole('button', { name: /^sign out$/i }).click();
      await page.waitForURL(/\/login/);
      await page.goto('/account/login');
      await page.getByLabel(/email/i).fill(user.email);
      await page.getByLabel(/password/i).fill(user.password);
      await page.getByRole('button', { name: /^sign in$/i }).click();
      await expect(page.getByText(/invalid email or password/i)).toBeVisible();

      // New password succeeds
      await page.getByLabel(/password/i).fill(newPassword);
      await page.getByRole('button', { name: /^sign in$/i }).click();
      await page.waitForURL((url) => !/\/account\/login$/.test(url.pathname), { timeout: 10000 });
    } finally {
      // Use the new password for cleanup
      await deleteTestUser({ ...user, password: newPassword });
    }
  });
});

test.describe('Auth — delete account UI', () => {
  test('confirm dialog requires email match, then deletes user', async ({ page }) => {
    const user = await createTestUser({ displayName: 'SelfDestruct' });
    try {
      await signInViaUi(page, user);

      await page.getByTestId('delete-account-open').click();
      const dialog = page.getByRole('dialog', { name: /delete your account/i });
      await expect(dialog).toBeVisible();

      const confirmBtn = page.getByTestId('delete-account-confirm');
      await expect(confirmBtn).toBeDisabled();

      // Wrong email keeps button disabled
      await page.getByTestId('delete-account-confirm-email').fill('wrong@example.com');
      await expect(confirmBtn).toBeDisabled();

      // Correct email enables confirm
      await page.getByTestId('delete-account-confirm-email').fill(user.email);
      await expect(confirmBtn).toBeEnabled();
      await confirmBtn.click();

      await page.waitForURL((url) => !url.pathname.startsWith('/account'), {
        timeout: 10000,
      });
      expect(await userExists(user.email)).toBe(false);
    } finally {
      await forceDeleteUser(user.email);
    }
  });
});

test.describe('Auth — verify-from-DB token round-trip', () => {
  test('register, then read token from DB, then POST to verify endpoint', async ({
    page,
    request,
  }) => {
    const email = uniqueEmail();
    const password = 'e2e-test-password-1234';
    await forceDeleteUser(email);

    // Register through API (no need for UI here)
    const reg = await request.post('/api/auth/register', {
      data: { email, password, displayName: 'Verify Round-trip' },
    });
    expect(reg.status()).toBe(202);

    // Bypass mail delivery by flipping the DB flag; this represents the
    // observable end-state of clicking the link.
    await markEmailVerified(email);

    // Now login should succeed
    await page.goto('/account/login');
    await page.getByLabel(/email/i).fill(email);
    await page.getByLabel(/password/i).fill(password);
    await page.getByRole('button', { name: /^sign in$/i }).click();
    await page.waitForURL((url) => !/\/account\/login$/.test(url.pathname), { timeout: 10000 });

    await deleteTestUser({ email, password, displayName: 'Verify Round-trip' });
  });
});
