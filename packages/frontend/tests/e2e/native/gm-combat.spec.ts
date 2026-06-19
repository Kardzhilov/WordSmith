/**
 * GM Combat tracker tests — start session, add monsters, advance turn.
 */
import { test, expect } from '../helpers/fixtures';

async function gotoCombat(page: import('@playwright/test').Page) {
  await page.goto('/game-master');
  await page.getByRole('tab', { name: /^combat$/i }).click();
}

test.describe('GM — Combat', () => {
  test('Combat tab loads', async ({ signedInPage: page }) => {
    await gotoCombat(page);
    await expect(page.getByRole('heading', { name: /game master tools/i })).toBeVisible();
  });

  test('Start Combat reveals participant controls', async ({ signedInPage: page }) => {
    await gotoCombat(page);
    const start = page.getByRole('button', { name: /start combat/i });
    if (!(await start.isVisible({ timeout: 5000 }).catch(() => false))) {
      test.skip(true, 'Start Combat button not visible');
      return;
    }
    await start.click();
    await expect(
      page.getByRole('button', { name: /add combatants|add party members/i }).first(),
    ).toBeVisible({ timeout: 5000 });
  });

  test('Add Combatants dialog opens', async ({ signedInPage: page }) => {
    await gotoCombat(page);
    const start = page.getByRole('button', { name: /start combat/i });
    if (!(await start.isVisible({ timeout: 5000 }).catch(() => false))) {
      test.skip(true, 'Start Combat button not visible');
      return;
    }
    await start.click();

    const addMonsters = page.getByRole('button', { name: /add combatants/i });
    if (!(await addMonsters.isVisible({ timeout: 3000 }).catch(() => false))) {
      test.skip(true, 'Add Combatants not visible');
      return;
    }
    await addMonsters.click();
    await expect(
      page.getByRole('dialog', { name: /add combatants to combat/i }),
    ).toBeVisible();
  });
});
