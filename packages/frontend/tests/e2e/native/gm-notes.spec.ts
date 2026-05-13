/**
 * GM Notes tab — minimal smoke. Notes sub-page is largely Drive-backed in the
 * current code path, so we only verify the tab loads.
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
