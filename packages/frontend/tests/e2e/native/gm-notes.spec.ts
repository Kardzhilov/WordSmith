/**
 * GM Notes tab — minimal smoke. We verify the tab loads and renders.
 */
import { test, expect } from '../helpers/fixtures';

test.describe('GM — Notes', () => {
  test('Notes tab loads without errors', async ({ signedInPage: page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/game-master');
    await page.getByRole('tab', { name: /^notes$/i }).click();
    await expect(
      page.getByRole('heading', { name: /game master tools/i }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });
});
