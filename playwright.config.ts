import { defineConfig, devices } from '@playwright/test';

// Allow a preinstalled Chromium to be used instead of Playwright's bundled
// download (e.g. sandboxed CI images that ship their own browser). Unset in a
// normal checkout, where `npx playwright install` provides the browser.
const chromiumExecutable = process.env['PLAYWRIGHT_CHROMIUM_EXECUTABLE'];

/**
 * Playwright drives the built app against a live dev server (web + API).
 * The axe WCAG 2.2 AA sweep lives in the e2e specs, not here.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  reporter: process.env['CI'] ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4200',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(chromiumExecutable ? { launchOptions: { executablePath: chromiumExecutable } } : {}),
      },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:4200',
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
  },
});
