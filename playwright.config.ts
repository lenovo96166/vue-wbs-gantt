import { defineConfig, devices } from '@playwright/test'

// Keep local proxy settings from intercepting the dev-server readiness probe.
for (const key of ['NO_PROXY', 'no_proxy']) {
  const current = process.env[key]
  process.env[key] = current ? `${current},127.0.0.1,localhost` : '127.0.0.1,localhost'
}

// Local runs use installed Chrome; CI uses the Playwright-managed Chromium.
const browserChannel = process.env.PLAYWRIGHT_CHANNEL || (process.env.CI ? '' : 'chrome')

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    ...(browserChannel ? { channel: browserChannel } : {}),
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop-chrome',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true,
    timeout: 30_000,
  },
})
