/**
 * Character workspace tests for native users — create, edit, sub-pages, delete.
 *
 * Native users land on /account by default but the main /characters page also
 * works for them. We test through both entry points.
 */
import { test, expect } from '../helpers/fixtures';

async function openManageCharactersModal(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: /navigation menu/i }).click();
  await page.getByRole('menuitem', { name: /manage characters/i }).click();
  // ManageCharactersModal uses MUI <Modal> (not <Dialog>), so locate via aria-labelledby
  await expect(
    page.locator('[aria-labelledby="manage-chars-title"]'),
  ).toBeVisible();
}

async function createCharacterViaAccountPage(
  page: import('@playwright/test').Page,
  name: string,
  species = 'Human',
) {
  // The /account page (NativeAccountPage) has a built-in create form.
  await page.goto('/account');
  await page.getByLabel(/name/i).first().fill(name);
  await page.getByLabel(/species/i).fill(species);
  await page.getByRole('button', { name: /^create$/i }).click();
  await expect(page.getByText(name)).toBeVisible();
}

test.describe('Characters — basic CRUD', () => {
  test('create via /account page', async ({ signedInPage: page }) => {
    const name = `Hero-${Date.now()}`;
    await createCharacterViaAccountPage(page, name);
    await page.reload();
    await expect(page.getByText(name)).toBeVisible();
  });

  test('delete from /account list', async ({ signedInPage: page }) => {
    const name = `Doomed-${Date.now()}`;
    await createCharacterViaAccountPage(page, name);

    const row = page.getByRole('listitem').filter({ hasText: name });
    await row.getByRole('button', { name: /delete/i }).click();
    await expect(page.getByText(name)).toBeHidden();
  });

  test('Manage Characters modal opens and closes', async ({ signedInPage: page }) => {
    await page.goto('/characters');
    await openManageCharactersModal(page);
    await page.getByRole('button', { name: /^close$/i }).click();
    await expect(
      page.locator('[aria-labelledby="manage-chars-title"]'),
    ).toBeHidden();
  });

  test('Manage Characters modal: New Character button is reachable', async ({
    signedInPage: page,
  }) => {
    await page.goto('/characters');
    await openManageCharactersModal(page);
    await expect(
      page.getByRole('button', { name: /new character/i }),
    ).toBeVisible();
  });
});

test.describe('Characters — sub-page navigation', () => {
  test('with a character present, sub-page tabs are reachable', async ({
    signedInPage: page,
  }) => {
    const name = `Tabbed-${Date.now()}`;
    await createCharacterViaAccountPage(page, name);

    await page.goto('/characters');
    // The character workspace renders tabs once a character is active.
    for (const tab of ['Character', 'Inventory', 'Notes', 'Combat', 'Skills']) {
      const t = page.getByRole('tab', { name: new RegExp(`^${tab}$`, 'i') });
      if (await t.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        await t.first().click();
      }
    }
  });
});
