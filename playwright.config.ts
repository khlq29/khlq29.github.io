import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  reporter: [['list'], ['html', { open: 'never' }]],
  captureGitInfo: { commit: false, diff: false }, // the report is public
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'Chromium', use: devices['Desktop Chrome'] },
    { name: 'Firefox', use: devices['Desktop Firefox'] },
    { name: 'WebKit', use: devices['Desktop Safari'] },
    { name: 'Android phone', use: devices['Pixel 7'] },
    { name: 'iPhone', use: devices['iPhone 15'] },
  ],
  webServer: {
    command: 'node serve.mjs',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true,
  },
});
