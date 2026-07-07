/**
 * Regression coverage for the AbilityModal "Select Ability Components" tabs.
 *
 * The tabs (Damage / Effect / Movement) use variant="scrollable" +
 * allowScrollButtonsMobile so that, on narrow mobile viewports, every tab
 * stays reachable via horizontal scroll / scroll buttons instead of being
 * clipped. jsdom cannot verify real layout, so this exercises it in a real
 * browser at an iPhone-SE-width viewport.
 *
 * The Special Combat Abilities section only renders when the character has
 * health and a channeling stone, so we seed those two fields through the API
 * (building them through the stats/inventory UI would be slow and brittle).
 */
import { test, expect } from '../helpers/fixtures';
import { apiLogin } from '../helpers/testUser';

test.describe('AbilityModal — component tabs on narrow viewport', () => {
  test('all three ability-component tabs are reachable and activatable at 375px', async ({
    signedInPage: page,
    account,
  }) => {
    test.setTimeout(90_000);

    // Create a character (desktop viewport: full-page reloads re-auth reliably).
    const name = `AbilityTabs-${Date.now()}`;
    await page.goto('/account');
    await page.getByLabel(/name/i).first().fill(name);
    await page.getByLabel(/species/i).fill('Human');
    await page.getByRole('button', { name: /^create$/i }).click();
    await expect(page.getByText(name)).toBeVisible();

    // Seed health + a channeling stone so the Special Combat Abilities section
    // renders (it is hidden at 0 HP and gated behind a channeling stone).
    const { ctx, accessToken } = await apiLogin(account);
    const authHeaders = { Authorization: `Bearer ${accessToken}` };
    try {
      const listRes = await ctx.get('/api/characters', { headers: authHeaders });
      const chars = (await listRes.json()) as Array<{ id: string; name: string }>;
      const target = chars.find((c) => c.name === name) ?? chars[0];
      expect(target, 'created character present in API list').toBeTruthy();
      const putRes = await ctx.put(`/api/characters/${target.id}`, {
        headers: authHeaders,
        data: {
          currentHealth: 10,
          maxHealth: 10,
          channelingStone: 'White',
          words: ['Fire'],
        },
      });
      expect(putRes.ok(), `character seed PUT status ${putRes.status()}`).toBeTruthy();
    } finally {
      await ctx.dispose();
    }

    // Load the workspace, then shrink to a narrow mobile viewport. Subsequent
    // navigation is client-side (no reload) so the session survives.
    await page.goto('/characters');
    await page.waitForLoadState('networkidle');
    await page.setViewportSize({ width: 375, height: 667 });

    // Navigate to the Combat sub-page via the slide-out ScrollNav.
    await page.getByRole('button', { name: /open navigation/i }).click();
    await page.getByRole('menuitem', { name: /^combat$/i }).click();

    // Open the create-ability modal.
    const accordion = page.getByText(/special combat abilities/i).first();
    await accordion.scrollIntoViewIfNeeded();
    await accordion.click();
    const addBtn = page.getByRole('button', { name: /add ability/i });
    await expect(addBtn).toBeEnabled();
    await addBtn.click();

    // The scrollable tablist keeps all three tabs present and accessible.
    const tablist = page.getByRole('tablist', { name: /ability component tabs/i });
    await expect(tablist).toBeVisible();
    const tabs = tablist.getByRole('tab');
    await expect(tabs).toHaveCount(3);

    const damageTab = tabs.filter({ hasText: /damage/i });
    const effectTab = tabs.filter({ hasText: /effect/i });
    const movementTab = tabs.filter({ hasText: /movement/i });
    await expect(damageTab).toHaveCount(1);
    await expect(effectTab).toHaveCount(1);
    await expect(movementTab).toHaveCount(1);

    // The last (Movement) tab is reachable via scroll and activates its panel.
    await movementTab.scrollIntoViewIfNeeded();
    await movementTab.click();
    await expect(movementTab).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText(/movement components/i).first()).toBeVisible();

    // Effect and Damage remain reachable/activatable too.
    await effectTab.scrollIntoViewIfNeeded();
    await effectTab.click();
    await expect(effectTab).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText(/effect components/i).first()).toBeVisible();

    await damageTab.scrollIntoViewIfNeeded();
    await damageTab.click();
    await expect(damageTab).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText(/damage components/i).first()).toBeVisible();
  });
});
