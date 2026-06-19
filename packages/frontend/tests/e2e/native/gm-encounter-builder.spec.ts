/**
 * GM Encounter Builder tests — open tab and smoke-test the draft controls.
 */
import { test, expect } from '../helpers/fixtures';

async function createCharacterAndParty(page: import('@playwright/test').Page) {
  const stamp = Date.now();
  const characterName = `EncounterHero-${stamp}`;
  const partyName = `Encounter Party ${stamp}`;

  await page.goto('/account');
  await page.getByLabel(/name/i).first().fill(characterName);
  await page.getByLabel(/species/i).fill('Human');
  await page.getByRole('button', { name: /^create$/i }).click();
  await expect(page.getByText(characterName)).toBeVisible({ timeout: 10000 });

  await page.goto('/characters/party');
  await page.getByRole('button', { name: /^create party$/i }).first().click();
  await page.getByLabel(/party name/i).fill(partyName);
  await page.getByRole('button', { name: /^create party$/i }).last().click();
  await expect(page.getByText(partyName)).toBeVisible({ timeout: 10000 });
}

async function gotoEncounterBuilder(page: import('@playwright/test').Page) {
  await page.goto('/game-master');
  await page.getByRole('tab', { name: /^encounter builder$/i }).click();
}

async function runSimulation(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: /run simulation/i }).click();
  await expect(page.getByText(/party win rate:/i)).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('tab', { name: /^party$/i })).toBeVisible();
  await expect(page.getByRole('tab', { name: /^enemy$/i })).toBeVisible();
  await page.getByRole('tab', { name: /^enemy$/i }).click();
  await expect(page.getByRole('list', { name: /simulation enemy results/i })).toBeVisible();
}

test.describe('GM — Encounter Builder', () => {
  test('Encounter Builder tab loads', async ({ signedInPage: page }) => {
    await gotoEncounterBuilder(page);
    await expect(page.getByRole('heading', { name: /game master tools/i })).toBeVisible();
    const builderHeading = page.getByRole('heading', { name: /^encounter builder$/i });
    const noPartyState = page.getByText(/select or create an api-backed party/i);
    await expect(builderHeading.or(noPartyState)).toBeVisible({ timeout: 10000 });
  });

  test('can add, save, and start combat from a bestiary monster draft', async ({ signedInPage: page }) => {
    await createCharacterAndParty(page);
    await gotoEncounterBuilder(page);

    const addButton = page.getByRole('button', { name: /^add .+/i }).first();
    await expect(addButton).toBeVisible({ timeout: 10000 });

    await addButton.click();
    await expect(page.getByText(/total threat/i)).toBeVisible();
    const saveButton = page.getByRole('button', { name: /^save$/i });
    await expect(saveButton).toBeEnabled();

    await page.getByLabel(/encounter name/i).fill(`Slime Drill ${Date.now()}`);
    await saveButton.click();
    await expect(page.getByText(/encounter saved/i)).toBeVisible({ timeout: 10000 });

    await runSimulation(page);

    await page.getByRole('button', { name: /start combat/i }).click();
    await expect(page.getByRole('tab', { name: /^combat$/i })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('button', { name: /add monsters/i })).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/no participants added yet/i)).toBeHidden({ timeout: 10000 });
  });
});