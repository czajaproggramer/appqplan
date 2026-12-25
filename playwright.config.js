const { defineConfig, devices } = require('@playwright/test');

const PORT = 4173;

module.exports = defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'en-GB',
    timezoneId: 'Europe/Warsaw',
    actionTimeout: 5000,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testIgnore: 'phone.spec.js' },
    { name: 'phone', use: { ...devices['Pixel 7'] }, testMatch: 'phone.spec.js' },
  ],
  webServer: {
    command: `npx --yes http-server@14.1.1 . -p ${PORT} -c-1 --silent`,
    port: PORT,
    reuseExistingServer: false,
    stdout: 'ignore',
    stderr: 'ignore',
  },
});
