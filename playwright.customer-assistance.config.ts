import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e', testMatch: 'customer-assistance.spec.ts', workers: 1,
  timeout: 120_000, expect: { timeout: 30_000 }, reporter: 'line',
  use: {
    baseURL: process.env.ASSISTANCE_PORTAL_URL || 'http://127.0.0.1:4173',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--no-zygote'] },
  },
});
