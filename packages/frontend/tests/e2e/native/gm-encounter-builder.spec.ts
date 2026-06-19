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
  await expect(page.getByText(/players win rate:/i)).toBeVisible({ timeout: 15000 });
  // Scope to the results tablist — the builder also has an "Enemies" add-source tab.
  const resultTabs = page.getByRole('tablist', { name: /simulation result teams/i });
  await expect(resultTabs.getByRole('tab', { name: /^players$/i })).toBeVisible();
  await expect(resultTabs.getByRole('tab', { name: /^enemies$/i })).toBeVisible();
  await resultTabs.getByRole('tab', { name: /^enemies$/i }).click();
  await expect(page.getByRole('list', { name: /simulation enemies results/i })).toBeVisible();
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

    // Add the active-party character (Party members tab) so the simulation has two teams.
    await page.getByRole('tab', { name: /party members/i }).click();
    await page.getByRole('button', { name: /^add encounterhero/i }).click();

    const saveButton = page.getByRole('button', { name: /^save$/i });
    await expect(saveButton).toBeEnabled();

    await page.getByLabel(/encounter name/i).fill(`Slime Drill ${Date.now()}`);
    await saveButton.click();
    await expect(page.getByText(/encounter saved/i)).toBeVisible({ timeout: 10000 });

    await runSimulation(page);

    await page.getByRole('button', { name: /start combat/i }).click();
    await expect(page.getByRole('tab', { name: /^combat$/i })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('button', { name: /add combatants/i })).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/no participants added yet/i)).toBeHidden({ timeout: 10000 });
  });

  test('assigns teams and carries them into the combat tracker', async ({ signedInPage: page }) => {
    await createCharacterAndParty(page);
    await gotoEncounterBuilder(page);

    // Add the first bestiary monster (defaults to the reserved Enemies team).
    const firstAdd = page.getByRole('button', { name: /^add .+/i }).first();
    await expect(firstAdd).toBeVisible({ timeout: 10000 });
    await firstAdd.click();

    // Create a custom team and reassign the monster to it (N-team / PvP).
    await page.getByLabel(/new team/i).fill('Raiders');
    await page.getByRole('button', { name: /^add team$/i }).click();
    await expect(page.getByText('Raiders')).toBeVisible();

    await page.getByRole('combobox').first().click();
    await page.getByRole('option', { name: 'Raiders' }).click();

    // Add a second, distinct bestiary monster that stays on the Enemies team.
    await page.getByRole('button', { name: /^add .+/i }).nth(1).click();

    await page.getByRole('button', { name: /start combat/i }).click();
    await expect(page.getByRole('tab', { name: /^combat$/i })).toHaveAttribute('aria-selected', 'true');

    // The team assignments are persisted into the live tracker's team legend.
    const legend = page.getByTestId('combat-team-legend');
    await expect(legend).toBeVisible({ timeout: 10000 });
    await expect(legend.getByText(/Raiders/)).toBeVisible();
    await expect(legend.getByText(/Enemies/)).toBeVisible();
  });
});