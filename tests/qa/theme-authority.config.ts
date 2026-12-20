import { defineConfig } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const port = Number(process.env.PW_THEME_AUTHORITY_PORT || 4395);
const chromiumPath = process.env.PW_CHROME_PATH?.trim();
const url = `http://127.0.0.1:${port}`;
export default defineConfig({
  testDir: '.',
  testMatch: 'theme-authority.spec.ts',
  retries: 0,
  workers: 1,
  reporter: [['line']],
  use: { baseURL: url, trace: 'retain-on-failure' },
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
