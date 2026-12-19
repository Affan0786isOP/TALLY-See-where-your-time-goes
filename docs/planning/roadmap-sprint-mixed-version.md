# Same-origin legacy write boundary

Served unchanged v1.2.1 from `24e5a4f` with distinct candidate fixture assets on the same loopback origin and in the same real browser context. The primary contained a future writer stamp and the test set up a real isolated ready receipt. Actual old Add and Clear all still acknowledged; Add changed the bytes, while Clear removed the primary. A fresh candidate observer detected fingerprint mismatch or unavailable primary and refused to reserve. **6/6 negative boundary tests** across Chromium 158, Firefox 162 and WebKit 27.2. This is detection by a fresh observer, not prevention of old writes or proof of freshness in suspended tabs. Actual candidate save and migrations remain disabled.

Build the exact old sources first, then run `TALLY_LEGACY_DIST=<exact old dist> npx playwright test --config tests/qa/study-receipt-legacy.config.ts` with supported browser binaries. Only fictional local data; do not run against production.
