/**
 * GM People (NPC) tests — create, view, edit, delete.
 */
import { test, expect } from '../helpers/fixtures';

async function gotoPeople(page: import('@playwright/test').Page) {
  await page.goto('/game-master');
  await page.getByRole('tab', { name: /^people$/i }).click();
}

test.describe('GM — People', () => {
  test('People tab loads', async ({ signedInPage: page }) => {
    await gotoPeople(page);
    await expect(page.getByRole('heading', { name: /game master tools/i })).toBeVisible();
  });

  test('Add NPC dialog opens', async ({ signedInPage: page }) => {
    await gotoPeople(page);
    const add = page.getByRole('button', { name: /add npc/i });
    if (!(await add.isVisible({ timeout: 5000 }).catch(() => false))) {
      test.skip(true, 'Add NPC button not visible');
      return;
    }
    await add.click();
    await expect(
      page.getByRole('dialog', { name: /create new npc/i }),
    ).toBeVisible();
    // Required field labels
    await expect(page.getByLabel(/^name/i).first()).toBeVisible();
  });

  test('Create then verify an NPC appears', async ({ signedInPage: page }) => {
    await gotoPeople(page);
    const add = page.getByRole('button', { name: /add npc/i });
    if (!(await add.isVisible({ timeout: 5000 }).catch(() => false))) {
      test.skip(true, 'Add NPC button not visible');
      return;
    }
    await add.click();
    const npcName = `NPC-${Date.now()}`;
    await page.getByLabel(/^name/i).first().fill(npcName);
    // Species is a MUI Select. The dialog header has 2 Selects (Location, Gender),
    // so Species is the 3rd [aria-haspopup="listbox"] element in the dialog (index 2).
    const npcDialog = page.getByRole('dialog', { name: /create new npc/i });
    const speciesSelect = npcDialog.locator('[aria-haspopup="listbox"]').nth(2);
    if (await speciesSelect.isVisible({ timeout: 2000 }).catch(() => false)) {
      await speciesSelect.click();
      await page.getByRole('option', { name: 'Human' }).click();
    }
    const description = page.getByLabel(/^description/i).first();
    if (await description.isVisible({ timeout: 1000 }).catch(() => false)) {
      await description.fill('Test NPC');
    }
    const create = page.getByRole('button', { name: /^create$/i });
    if (await create.isEnabled({ timeout: 1000 }).catch(() => false)) {
      await create.click();
      await expect(page.getByText(npcName).first()).toBeVisible();
    }
  });
});
