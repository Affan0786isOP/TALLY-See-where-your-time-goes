import { defineConfig } from '@playwright/test';

const chromiumPath = process.env.PW_CHROME_PATH?.trim();

export default defineConfig({
  testDir: '.',
  testMatch: 'guarded-profile-isolation.spec.ts',
  retries: 0,
  workers: 1,
  reporter: [['line']],
  projects: (['chromium', 'firefox', 'webkit'] as const).map(browserName => ({
    name: browserName,
    use: {
      browserName,
      timezoneId: 'Asia/Kolkata',
      ...(browserName === 'chromium' && chromiumPath ? { launchOptions: { executablePath: chromiumPath } } : {}),
    },
  })),
});
