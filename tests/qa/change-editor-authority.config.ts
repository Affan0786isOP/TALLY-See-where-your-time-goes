import { defineConfig } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const port = Number(process.env.PW_CHANGE_EDITOR_PORT || 4401);
const chromiumPath = process.env.PW_CHROME_PATH?.trim();
const url = `http://127.0.0.1:${port}`;
export default defineConfig({
  testDir: '.',
  testMatch: 'change-editor-authority.spec.ts',
  outputDir: '../../test-results/change-editor-authority',
  retries: 0,
  workers: 1,
  reporter: [['line']],
  use: { baseURL: url, timezoneId: "Asia/Kolkata", trace: 'retain-on-failure' },
  webServer: {
    command: `node ./node_modules/vite/bin/vite.js --host 127.0.0.1 --port ${port} --strictPort`,
    cwd: fileURLToPath(new URL('../../', import.meta.url)),
    url,
    reuseExistingServer: false,
  },
  projects: (['chromium', 'firefox', 'webkit'] as const).map(browserName => ({
    name: browserName,
    use: { browserName,
      ...(browserName === 'chromium' && chromiumPath ? { launchOptions: { executablePath: chromiumPath } } : {}),
    },
  })),
});
