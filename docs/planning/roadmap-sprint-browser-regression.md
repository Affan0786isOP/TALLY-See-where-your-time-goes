# Full browser regression · local

Candidate: `b17e0791e88f7022eb929e0735b66ed1c891ce43` on the private sprint branch. Compared 197 tracked runtime/assets/test/config blob hashes against the local snapshot with no mismatches. Debian, Node 24.24.0, Chromium 158, Playwright 1.66.0.

- Combined local `npm run check`: **774** unit/component tests, lint, TypeScript, production build, JS/CSS/font budgets, QA IDs and font verification. JS 91.19 KiB gzip versus a 100 KiB budget.
- Serial targeted Chromium at both viewports after the announcement review: **62/62** passed, including the earlier renderer-crash scenario, reminder channels, exam availability and Goal errors.
- Full default Chromium suite with two workers: **505 passed, 5 expected skips, 0 failures** across 510 cases, about 3.5 minutes. Build candidate first, then run `npx playwright test --workers 2`; use `PW_CHROME_PATH` if supplying the supported Chromium executable and a free `PW_PORT`. The five skips are the desktop instances of phone-only scenarios. Do not add the targeted suite to the full result as if the cases were distinct.
- This supersedes the initial default Chromium run (479 pass, four skips, eight generic announcement-selector failures and one renderer crash). It does not supersede the deliberately opt-in real simultaneous-write diagnostic, which still loses acknowledged fictional writes in some overlapping saves.

Not verified by this default run: physical devices, spoken screen reader, public deployment, production data, durable Focus-to-History, migration, Restore or Undo. No GitHub Actions was inspected or run manually and no deployment or submission was initiated.
