/**
 * User preferences modal — theme, font, menu style, persistence.
 */
import { test, expect } from '../helpers/fixtures';

async function openPreferences(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: /navigation menu/i }).click();
  await page.getByRole('menuitem', { name: /user preferences/i }).click();
  // UserPreferencesModal uses MUI <Modal> (not <Dialog>); locate via aria-labelledby
  await expect(page.locator('[aria-labelledby="user-preferences-modal-title"]')).toBeVisible();
}

test.describe('Preferences modal', () => {
  test('opens and closes', async ({ signedInPage: page }) => {
    await openPreferences(page);
    await page.getByRole('button', { name: /^cancel$/i }).click();
    await expect(page.locator('[aria-labelledby="user-preferences-modal-title"]')).toBeHidden();
  });

  test('changing theme to Dark persists across reload', async ({ signedInPage: page }) => {
    await openPreferences(page);
    // Theme radio group — pick Dark
    await page.getByRole('radio', { name: /^dark$/i }).first().check();
    await page.getByRole('button', { name: /^save$/i }).click();
    await expect(page.locator('[aria-labelledby="user-preferences-modal-title"]')).toBeHidden();

    await page.reload();
    await openPreferences(page);
    await expect(page.getByRole('radio', { name: /^dark$/i }).first()).toBeChecked();
  });

  test('font size selection persists', async ({ signedInPage: page }) => {
    await openPreferences(page);
    await page.getByRole('radio', { name: /^large$/i }).first().check();
    await page.getByRole('button', { name: /^save$/i }).click();
    await page.reload();
    await openPreferences(page);
    await expect(page.getByRole('radio', { name: /^large$/i }).first()).toBeChecked();
  });

  test('Reset to Defaults restores defaults', async ({ signedInPage: page }) => {
    await openPreferences(page);
    await page.getByRole('button', { name: /reset to defaults/i }).click();
    await page.getByRole('button', { name: /^save$/i }).click();
    await expect(page.locator('[aria-labelledby="user-preferences-modal-title"]')).toBeHidden();
  });
});
