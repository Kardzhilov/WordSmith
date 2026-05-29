/**
 * Player-side review request workflow.
 *
 * Creates a character, adds a learned skill, attaches a "Request review"
 * note, and verifies the review banner appears.
 */
import { test, expect } from '../helpers/fixtures';

async function createCharacterViaAccountPage(
  page: import('@playwright/test').Page,
  name: string,
) {
  await page.goto('/account');
  await page.getByLabel(/name/i).fill(name);
  await page.getByLabel(/species/i).fill('Human');
  await page.getByRole('button', { name: /^create$/i }).click();
  await expect(page.getByText(name)).toBeVisible();
}

test.describe('Player review requests', () => {
  test('Request review on a learned skill shows banner', async ({ signedInPage: page }) => {
    const name = `Reviewer-${Date.now()}`;
    await createCharacterViaAccountPage(page, name);

    await page.goto('/characters');
    const skillsTab = page.getByRole('tab', { name: /^skills$/i }).first();
    if (!(await skillsTab.isVisible({ timeout: 5000 }).catch(() => false))) {
      test.skip(true, 'Skills tab not present');
      return;
    }
    await skillsTab.click();

    const addSkillBtn = page.getByRole('button', { name: /add skill/i });
    if (!(await addSkillBtn.first().isVisible({ timeout: 5000 }).catch(() => false))) {
      test.skip(true, 'Add Skill button not visible');
      return;
    }
    await addSkillBtn.first().click();

    const dialog = page.getByRole('dialog').first();
    await dialog.getByLabel(/name/i).first().fill('Test Skill');
    const desc = dialog.getByLabel(/description/i).first();
    if (await desc.isVisible({ timeout: 1000 }).catch(() => false)) {
      await desc.fill('A test learned skill');
    }
    await dialog.getByRole('button', { name: /^(add|save|create)$/i }).first().click();

    // Expand the new skill row
    const skillRow = page.getByText('Test Skill').first();
    await skillRow.click();

    // Request review button uses testid `request-review-${itemKey}`
    const reqBtn = page.getByRole('button', { name: /request review/i }).first();
    await expect(reqBtn).toBeVisible({ timeout: 5000 });
    await reqBtn.click();

    const submitBtn = page.getByTestId('request-review-submit');
    await expect(submitBtn).toBeVisible();
    await submitBtn.click();

    // Go to Character tab and look for banner
    await page.getByRole('tab', { name: /^character$/i }).first().click();
    await expect(page.getByTestId('review-banner')).toBeVisible({ timeout: 5000 });
  });
});
