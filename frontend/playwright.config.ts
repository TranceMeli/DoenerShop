import { defineConfig, devices } from '@playwright/test'

/**
 * End to end tests run against their own backend on port 8101 (test environment, own database,
 * demo fixtures) and their own Vite server on port 5274, so the development data stays untouched.
 */
const kiosk = { width: 800, height: 1280 }
// Firefox and WebKit need their own browser downloads, so they run in CI (or with CI=true)
const otherBrowsers = process.env.CI
  ? [
      { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport: kiosk } },
      { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: kiosk } },
    ]
  : []

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  workers: 1,
  reporter: [['list']],
  // a test that only passes on the second try is reported as flaky, not hidden
  retries: 1,
  use: {
    baseURL: 'http://localhost:5274',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  // the kiosk is a portrait screen, the phone project checks that narrow screens work as well
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: kiosk } },
    ...otherBrowsers,
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      command:
        'php bin/console doctrine:schema:drop --force --full-database --env=test && php bin/console doctrine:schema:create --env=test && php bin/console doctrine:fixtures:load --no-interaction --env=test && php -d variables_order=EGPCS -S localhost:8101 -t public',
      cwd: '../backend',
      url: 'http://localhost:8101/api/health',
      env: { APP_ENV: 'test' },
      stdout: 'ignore',
      stderr: 'ignore',
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: 'npm run dev -- --port 5274 --bypass-lock',
      url: 'http://localhost:5274',
      env: { API_TARGET: 'http://localhost:8101' },
      reuseExistingServer: false,
    },
  ],
})
