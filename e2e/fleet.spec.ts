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
    // Wait for real data rows (tag links), not the transient empty-state row.
    const rows = page.locator('table tbody tr td.mono a');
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

test.describe('Machine detail', () => {
  test('a fleet row links through to the machine detail page', async ({ page }) => {
    await signIn(page, 'operator');
    const firstTag = page.locator('table tbody tr td.mono a').first();
    const tag = (await firstTag.textContent())?.trim() ?? '';
    await firstTag.click();
    await expect(page).toHaveURL(new RegExp(`/machine/${tag}$`));
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText(tag).first()).toBeVisible();
    // The trend chart renders its SVG.
    await expect(page.locator('svg[role="img"] path.chart__line')).toBeVisible();
    // Back link returns to the fleet.
    await page.getByRole('link', { name: /back to fleet/i }).click();
    await expect(page.getByRole('heading', { name: /fleet overview/i })).toBeVisible();
  });
});

test.describe('Events log (virtualised)', () => {
  test('virtualises 12k rows and filters by severity, persisting in the URL', async ({ page }) => {
    await signIn(page, 'operator');
    await page.getByRole('link', { name: /^events$/i }).click();
    await expect(page.getByRole('heading', { name: /^events$/i })).toBeVisible();

    // 12k total, but only a small window of rows is in the DOM.
    await expect(page.getByText(/12000 events match/i)).toBeVisible();
    const rows = page.locator('.log__viewport .log__row');
    await expect(rows.first()).toBeVisible();
    expect(await rows.count()).toBeLessThan(60);

    // Filter to critical → only critical rows, and the URL remembers it.
    await page.getByLabel(/severity/i).selectOption('critical');
    await expect(page.locator('.sev--critical').first()).toBeVisible();
    await expect(page.locator('.sev--info')).toHaveCount(0);
    await expect(page).toHaveURL(/severity=critical/);

    // Reload keeps the filter (URL-driven state).
    await page.reload();
    await expect(page.getByLabel(/severity/i)).toHaveValue('critical');
    await expect(page.locator('.sev--info')).toHaveCount(0);
  });

  test('exports the filtered set to a CSV download', async ({ page }) => {
    await signIn(page, 'operator');
    await page.goto('/events?severity=critical');
    await page.getByRole('heading', { name: /^events$/i }).waitFor();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /export csv/i }).click(),
    ]);
    expect(download.suggestedFilename()).toBe('events.csv');
  });

  test('the events page has no WCAG 2.2 AA violations', async ({ page }) => {
    await signIn(page, 'operator');
    await page.goto('/events');
    await page.getByRole('heading', { name: /^events$/i }).waitFor();
    await page.locator('.log__viewport .log__row').first().waitFor();
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe('Maintenance assistant (deferred panel)', () => {
  test('opens on interaction and answers a grounded question with a citation', async ({ page }) => {
    await signIn(page, 'operator');
    // The panel is @defer (on interaction) — absent until the placeholder is used.
    await expect(page.getByRole('textbox', { name: /your question/i })).toHaveCount(0);
    await page.getByRole('button', { name: /ask the maintenance assistant/i }).click();

    const question = page.getByRole('textbox', { name: /your question/i });
    await question.fill('What temperature counts as a fault?');
    await page.getByRole('button', { name: /^ask$/i }).click();

    await expect(page.locator('.assistant__answer')).toBeVisible();
    await expect(page.locator('.assistant__answer--refused')).toHaveCount(0);
    await expect(page.locator('.assistant__citation').first()).toBeVisible();
  });

  test('the loaded assistant panel has no WCAG 2.2 AA violations', async ({ page }) => {
    await signIn(page, 'supervisor');
    await page.getByRole('button', { name: /ask the maintenance assistant/i }).click();
    await expect(page.getByRole('textbox', { name: /your question/i })).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe('Acknowledge (role gate)', () => {
  test('an operator sees no acknowledge control', async ({ page }) => {
    await signIn(page, 'operator');
    await expect(page.getByRole('button', { name: /acknowledge/i })).toHaveCount(0);
  });

  test('a supervisor can acknowledge a fault', async ({ page }) => {
    await signIn(page, 'supervisor');
    const ackButton = page.getByRole('button', { name: /acknowledge/i }).first();
    await expect(ackButton).toBeVisible();
    await ackButton.click();
    // The row flips to an acknowledged marker naming the supervisor.
    await expect(page.getByText(/ack'd by supervisor/i).first()).toBeVisible();
  });
});
