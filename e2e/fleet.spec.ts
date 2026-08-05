import AxeBuilder from '@axe-core/playwright';
import { Page, expect, test } from '@playwright/test';

/**
 * Smoke + accessibility gate. axe runs against the real rendered pages; a WCAG
 * 2.2 AA violation fails the build. The fleet now sits behind the auth guard,
 * so every fleet check signs in first.
 */

async function signIn(page: Page, username: string): Promise<void> {
  await page.goto('/login');
  await page.getByLabel(/username/i).fill(username);
  await page.getByLabel(/password/i).fill(username);
  await page.getByRole('button', { name: /^sign in$/i }).click();
  await page.getByRole('heading', { name: /fleet overview/i }).waitFor();
}

test.describe('Sign in', () => {
  test('an unauthenticated visitor is redirected to login', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /sign in/i })).toBeVisible();
  });

  test('the login page has no WCAG 2.2 AA violations', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('heading', { name: /sign in/i }).waitFor();
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe('Fleet dashboard', () => {
  test('loads and populates the fleet table after sign-in', async ({ page }) => {
    await signIn(page, 'operator');
    const rows = page.locator('table tbody tr');
    await expect(rows.first()).toBeVisible();
    expect(await rows.count()).toBeGreaterThan(1);
  });

  test('has no detectable WCAG 2.2 AA violations', async ({ page }) => {
    await signIn(page, 'supervisor');
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});

