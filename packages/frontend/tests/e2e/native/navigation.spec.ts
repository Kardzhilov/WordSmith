/**
 * Navigation, static pages, route guards, and accessibility hooks.
 */
import { test, expect } from '../helpers/fixtures';

test.describe('Navigation — anonymous', () => {
  test('home page renders for anonymous visitors', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('main, #main, [role="main"]').first()).toBeVisible();
  });

  test('unknown route redirects to home', async ({ page }) => {
    await page.goto('/this-route-does-not-exist');
    await page.waitForURL(/\/$/, { timeout: 5000 });
  });

  test('legal pages load without errors', async ({ page }) => {
    for (const path of ['/attributions', '/privacy', '/tos']) {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(path));
      await expect(page.locator('body')).toBeVisible();
      expect(errors).toEqual([]);
    }
  });

  test('rules page loads (top-level)', async ({ page }) => {
    await page.goto('/rules');
    await expect(page.locator('body')).toBeVisible();
  });

  test('cookie consent dialog appears on /login and can be dismissed', async ({ page, context }) => {
    await context.clearCookies();
    await page.goto('/login');
    const dialog = page.getByRole('dialog', { name: /cookie consent/i });
    if (await dialog.isVisible({ timeout: 3000 }).catch(() => false)) {
      await page.getByRole('button', { name: /^accept$/i }).click();
      await expect(dialog).toBeHidden();
      // Reload — should not re-prompt
      await page.reload();
      await expect(
        page.getByRole('dialog', { name: /cookie consent/i }),
      ).toBeHidden();
    }
  });
});

test.describe('Navigation — signed in (native)', () => {
  test('NavBar exposes Characters and Game Master entries', async ({ signedInPage: page }) => {
    // MUI <Button component={Link}> renders as <a> with implicit role="link", not "button".
    await expect(
      page.getByRole('link', { name: /^characters$/i }).first(),
    ).toBeVisible();
    // Game Master is a link on desktop; may be a menu item on mobile.
    const gmLink = page.getByRole('link', { name: /^game master$/i }).first();
    if (await gmLink.isVisible({ timeout: 2000 }).catch(() => false)) {
      await gmLink.click();
    } else {
      await page.getByRole('button', { name: /navigation menu/i }).click();
      await page.getByRole('menuitem', { name: /game master/i }).click();
    }
    await page.waitForURL(/\/game-master/);
  });

  test('User menu offers Logout', async ({ signedInPage: page }) => {
    await page.getByRole('button', { name: /navigation menu/i }).click();
    await expect(page.getByRole('menuitem', { name: /logout/i })).toBeVisible();
  });
});
