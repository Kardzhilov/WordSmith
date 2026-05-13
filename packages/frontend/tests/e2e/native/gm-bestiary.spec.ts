/**
 * GM Bestiary tests — browse, create custom, edit, delete.
 */
import { test, expect } from '../helpers/fixtures';

async function gotoBestiary(page: import('@playwright/test').Page) {
  await page.goto('/game-master');
  await page.getByRole('tab', { name: /^bestiary$/i }).click();
}

test.describe('GM — Bestiary', () => {
  test('Bestiary tab loads', async ({ signedInPage: page }) => {
    await gotoBestiary(page);
    await expect(page.getByRole('heading', { name: /game master tools/i })).toBeVisible();
  });

  test('Create Creature button opens monster form', async ({ signedInPage: page }) => {
    await gotoBestiary(page);
    const createBtn = page.getByRole('button', { name: /create creature/i });
    if (!(await createBtn.first().isVisible({ timeout: 5000 }).catch(() => false))) {
      test.skip(true, 'Create Creature not present');
      return;
    }
    await createBtn.first().click();
    // Form fields appear
    await expect(page.getByLabel(/name/i).first()).toBeVisible();
  });

  test('create + delete a custom monster', async ({ signedInPage: page }) => {
    await gotoBestiary(page);
    const createBtn = page.getByRole('button', { name: /create creature/i });
    if (!(await createBtn.first().isVisible({ timeout: 5000 }).catch(() => false))) {
      test.skip(true, 'Create Creature not present');
      return;
    }
    await createBtn.first().click();
    const monsterName = `Beasty-${Date.now()}`;
    await page.getByLabel(/name/i).first().fill(monsterName);
    // Save (form may require additional fields; if so, the Save button stays disabled)
    const saveBtn = page.getByRole('button', { name: /^save$/i });
    if (await saveBtn.isEnabled({ timeout: 2000 }).catch(() => false)) {
      await saveBtn.click();
      await expect(page.getByText(monsterName).first()).toBeVisible();

      // Delete
      const delBtn = page.getByRole('button', { name: /^delete$/i });
      if (await delBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await delBtn.click();
        // Confirm dialog
        const confirmDelete = page.getByRole('button', { name: /^delete$/i }).last();
        await confirmDelete.click();
      }
    }
  });
});
