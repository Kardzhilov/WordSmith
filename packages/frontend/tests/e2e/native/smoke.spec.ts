/**
 * Smoke / integration journey — register through delete-account in one test.
 *
 * Acts as a sanity check that the major flows compose together end-to-end.
 */
import { test, expect, signInViaUi } from '../helpers/fixtures';
import {
  createTestUser,
  deleteTestUser,
} from '../helpers/testUser';
import { forceDeleteUser, userExists } from '../helpers/prismaTestHelper';

test('smoke — create user, sign in, create character, visit GM, delete account', async ({ page }) => {
  const user = await createTestUser({ displayName: 'Smoker' });
  let cleaned = false;
  try {
    await signInViaUi(page, user);

    // Create a character via /account
    const charName = `Smoke-${Date.now()}`;
    await page.getByLabel(/name/i).fill(charName);
    await page.getByLabel(/species/i).fill('Human');
    await page.getByRole('button', { name: /^create$/i }).click();
    await expect(page.getByText(charName)).toBeVisible();

    // Visit /characters
    await page.goto('/characters');
    await expect(page).toHaveURL(/\/characters/);

    // Visit /game-master
    await page.goto('/game-master');
    await expect(
      page.getByRole('heading', { name: /game master tools/i }),
    ).toBeVisible();

    // Delete the account from /account
    await page.goto('/account');
    await page.getByTestId('delete-account-open').click();
    await page.getByTestId('delete-account-confirm-email').fill(user.email);
    await page.getByTestId('delete-account-confirm').click();
    await page.waitForURL((url) => !url.pathname.startsWith('/account'), {
      timeout: 10000,
    });
    expect(await userExists(user.email)).toBe(false);
    cleaned = true;
  } finally {
    if (!cleaned) {
      await deleteTestUser(user).catch(() => forceDeleteUser(user.email));
    }
  }
});
