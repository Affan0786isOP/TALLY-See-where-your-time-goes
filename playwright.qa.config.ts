import { defineConfig } from '@playwright/test';
import base, { getChromiumLaunchOptions } from './playwright.config';

// Firefox supports narrow viewports but not Playwright's isMobile emulation.
const chromiumLaunchOptions = getChromiumLaunchOptions();
const browserRegressionSpecs = /(?:keyboard-mobile|scrollbars|focus-acceptance|help|public|edit|seo|dashboard-redesign|core-gate|extras|extras-integration|exam-exits|dialog-navigation|weekly-comparison|rescue-copies|history-filter-focus|exam-action-a11y|profile-(?:restore-reviews|activity-boundary|revision-exam|revision-preferences|focus-rounding|focus-return|review-limit|focus-permissions|review-draft|review-fault|focus-destination|focus-subject|reset-integrity|preferences-fault|undo-fault|writer-floor|capacity|restore-large|persist|invalid-backup|builtins|timing|timing-break|review-discard|switch|pending-copy|sample|recovery|focus|focus-race|focus-queue|receipts|mini|reports|plan|appearance|progress|recap|zoom|offline|workspace-restore|temporary|backup|reminders|tools|tools-a11y|data-a11y|restore|undo-expiry|restore-fault))\.spec\.ts$/;
const storageSpike = process.env.TALLY_S0_SPIKE === '1';
const engines = ['chromium', 'firefox', 'webkit'] as const;
export default defineConfig({
  ...base,
  testMatch: storageSpike ? /focus-(?:lock|idb|peek|run)-spike\.qa\.ts$/ : browserRegressionSpecs,
  retries: 0,
  workers: 1,
  projects: engines.flatMap(browserName => [320, 1280].map(width => ({
    name: `${browserName}-${width}`,
    use: {
      browserName,
      ...(browserName === 'chromium' && chromiumLaunchOptions ? { launchOptions: chromiumLaunchOptions } : {}),
      viewport: { width, height: width === 320 ? 640 : 720 },
      hasTouch: width === 320,
      reducedMotion: browserName === 'chromium' ? 'reduce' as const : 'no-preference' as const,
    },
  }))),
});
