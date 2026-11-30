import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  reporter: [
    ['list'],
    ['allure-playwright', { resultsDir: 'test-results/allure', detail: false }],
  ],
  use: {
    baseURL: process.env.API_URL || 'http://localhost:8080',
  },
});
