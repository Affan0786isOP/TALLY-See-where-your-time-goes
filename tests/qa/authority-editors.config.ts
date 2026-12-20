import { defineConfig } from '@playwright/test';
import authority from './study-authority.config';

// Run all editor races against one loopback server. Each case still gets its
// own browser context, including any second tab opened by the test.
export default defineConfig({
  ...authority,
  testMatch: [
    'real-editor-authority.spec.ts',
    'change-editor-authority.spec.ts',
    'goal-editor-authority.spec.ts',
    'exam-editor-authority.spec.ts',
    'exam-change-authority.spec.ts',
    'theme-authority.spec.ts',
  ],
});
