import { defineConfig } from '@playwright/test';
import base from './playwright.config';

// Firefox supports narrow viewports but not Playwright's isMobile emulation.
const engines = ['chromium', 'firefox', 'webkit'] as const;
export default defineConfig({
  ...base,
  testMatch: /(?:public|core-gate|extras|extras-integration|exam-exits|dialog-navigation)\.spec\.ts$/,
  retries: 0,
  workers: 1,
  projects: engines.flatMap(browserName => [320, 1280].map(width => ({
    name: `${browserName}-${width}`,
    use: {
      browserName,
      viewport: { width, height: width === 320 ? 640 : 720 },
      hasTouch: width === 320,
      reducedMotion: browserName === 'chromium' ? 'reduce' as const : 'no-preference' as const,
    },
  }))),
});
