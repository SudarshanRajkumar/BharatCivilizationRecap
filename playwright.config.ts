import { defineConfig, devices } from '@playwright/test'
// Set PLAYWRIGHT_CHROMIUM to use an already installed browser instead of the bundled download.
const executablePath = process.env.PLAYWRIGHT_CHROMIUM || undefined
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  use: { baseURL: 'http://127.0.0.1:3080', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: { command: 'npm run start -- -l 3080', port: 3080, reuseExistingServer: false },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], launchOptions: { executablePath } } },
    {
      name: 'mobile-2d',
      use: { ...devices['Pixel 7'], launchOptions: { executablePath, args: ['--disable-webgl'] } },
    },
  ],
})
