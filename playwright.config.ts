import { defineConfig, devices } from '@playwright/test';

export function getChromiumLaunchOptions(): { executablePath: string } | undefined {
  const chromePath = process.env.PW_CHROME_PATH?.trim();
  return chromePath ? { executablePath: chromePath } : undefined;
}

const chromiumLaunchOptions = getChromiumLaunchOptions();
const port = Number(process.env.PW_PORT ?? 4174);
const previewUrl = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [
        ['github'],
        ['html', { open: 'never' }],
        ['junit', { outputFile: 'test-results/junit.xml' }],
      ]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: previewUrl,
    timezoneId: 'Asia/Kolkata',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium-desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
        ...(chromiumLaunchOptions ? { launchOptions: chromiumLaunchOptions } : {}),
      },
    },
    {
      name: 'chromium-mobile',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 320, height: 640 },
        hasTouch: true,
        isMobile: true,
        ...(chromiumLaunchOptions ? { launchOptions: chromiumLaunchOptions } : {}),
      },
    },
  ],
  webServer: {
    // Allow another preview on a different port, but never test an existing server.
    command: `node ./node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port ${port} --strictPort --bypass-lock`,
    url: previewUrl,
    reuseExistingServer: false,
  },
});
