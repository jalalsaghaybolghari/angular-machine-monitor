import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/**
 * Smoke + accessibility gate for the fleet dashboard. axe runs against the real
 * rendered page; a WCAG 2.2 AA violation fails the build. This is the a11y net
 * every future page is expected to extend, not the whole story.
 */
test.describe('Fleet dashboard', () => {
  test('loads and populates the fleet table', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /fleet overview/i })).toBeVisible();
    // The seeded fleet is 24 machines; wait for at least one data row.
    const rows = page.locator('table tbody tr');
    await expect(rows.first()).toBeVisible();
    expect(await rows.count()).toBeGreaterThan(1);
  });

  test('has no detectable WCAG 2.2 AA violations', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('heading', { name: /fleet overview/i }).waitFor();
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});
