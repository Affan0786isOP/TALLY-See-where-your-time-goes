import { defineConfig } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import base from '../../playwright.qa.config';

if (!base.webServer || Array.isArray(base.webServer)) throw new Error('Expected a single preview server');

export default defineConfig({
  ...base,
  testDir: '.',
  testMatch: 'profile-performance.spec.ts',
  outputDir: '../../test-results/profile-performance',
  projects: base.projects?.filter(project => project.name?.endsWith('-1280')),
  webServer: {
    ...base.webServer,
    cwd: fileURLToPath(new URL('../../', import.meta.url)),
  },
});
