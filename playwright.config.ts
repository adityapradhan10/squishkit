import { defineConfig, devices } from '@playwright/test';

const port = 4322;
export default defineConfig({
  testDir: '.',
  testMatch: ['e2e/**/*.spec.ts', 'src/tools/*/e2e.spec.ts'],
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, grep: /@mobile/ },
    { name: 'mobile-webkit', use: { ...devices['iPhone 15'] }, grep: /@mobile/ },
  ],
  webServer: {
    command: `tsx scripts/serve.ts ${port}`,
    url: `http://127.0.0.1:${port}/en/`,
    reuseExistingServer: !process.env['CI'],
  },
});
