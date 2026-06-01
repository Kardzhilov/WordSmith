import { defineConfig, devices } from '@playwright/test';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:5173';

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests/e2e',

  /* Run tests in files in parallel */
  fullyParallel: true,

  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,

  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,

  /* Workers: parallel locally, conservative on CI */
  workers: process.env.CI ? 2 : 4,

  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: 'html',

  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: BASE_URL,

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',

    /* Screenshot on failure */
    screenshot: 'only-on-failure',

    /* Video on failure */
    video: 'retain-on-failure',
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  /* Start the Vite dev server and a test-configured backend. Both honour
     reuseExistingServer so a developer running `npm run dev` separately is
     supported. Backend forces AUTO_VERIFY_EMAIL=false so verification-flow
     tests exercise the real email path (separate from the local-dev default). */
  webServer: [
    {
      command: 'npm -w @wordsmith/frontend run dev -- --host 0.0.0.0',
      cwd: '../..',
      url: 'http://localhost:5173',
      reuseExistingServer: true,
      timeout: 120000,
    },
    {
      command: 'npm -w @wordsmith/backend run dev',
      cwd: '../..',
      url: 'http://localhost:3000/api/health',
      reuseExistingServer: true,
      timeout: 120000,
      env: {
        AUTO_VERIFY_EMAIL: 'false',
      },
    },
  ],
});
