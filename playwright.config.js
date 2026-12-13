import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  timeout: 45_000,
  reporter: [
    ['list'],
    ['allure-playwright', { resultsDir: 'test-results/allure', detail: false }],
  ],
  use: {
    baseURL: 'http://www.uitestingplayground.com',
    channel: 'chromium',
    screenshot: 'only-on-failure',
  },
});
