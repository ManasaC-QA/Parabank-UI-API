import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 120000,
  expect: {
    timeout: 60000
  },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reportSlowTests: { threshold: 60000, max: 5 },
  maxFailures: 1,
  reporter: 'html',
  use: {
    baseURL: 'https://parabank.parasoft.com',
    trace: 'retain-on-failure',
    headless: false,
    viewport: { width: 1280, height: 720 },
    navigationTimeout: 30000,
    actionTimeout: 15000,
    video: 'retain-on-failure'
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    }
  ],
});
