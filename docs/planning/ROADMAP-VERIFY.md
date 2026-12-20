# Verification ledger

## v1.4.1 competition-readiness (20 December 2026)

Fresh integrated baseline d354711. Linux Node 24.24.0/npm 11.21.3. Full npm check 1,305/1,305 tests, lint, types, build, budget, QA-ID and font checks passed. External Chromium targeted reruns covered all mandatory feature journeys at 320/1280 in both themes. Two selected-profile restart tests passed after synchronizing their sample action. Default Chromium completed 890 passed, 7 failed and 5 skipped of 902 scheduled; five failed cases passed in targeted corrections, while animated selected-profile theme cases crashed on both widths of the substitute executable. Firefox core gate passed 16/16, and theme persistence passed 2/2 in Firefox and 2/2 in reduced-motion Chromium. See [readiness report](v1.4.1-readiness.md) for exact evidence, initial stale-assertion failures, bounded secret scan, npm audit and open browser/deployment gates.

## Presets and fullscreen on parent e985f62a345e55f1edca67bc47e7a203ad0f2067

Windows Node 24.18.0. Typecheck and targeted ESLint passed. npm test -- focus profile --maxWorkers=2 passed 182/182, including pin replacement, reset and stale commands. Build and budgets passed.

- Playwright profile-focus.spec.ts --workers=1 --reporter=list passed 10/10 in Chromium. node node_modules/@playwright/test/cli.js test -c playwright.qa.config.ts profile-focus.spec.ts --reporter=list passed 30/30 (Chromium, Firefox and WebKit at 320 and 1280). Zero skips. These overlap. Includes three timer modes, preset persistence, reset and denied browser fullscreen with Escape. Native fullscreen lifecycle remains open. The browser build preceded the final wording and settings cleanup.

## Timer recovery on parent e7dd3359dc6e0f787be3a32e536858d19659bbc4

Windows Node 24.18.0. Build and budgets passed. Playwright profile-focus.spec.ts restart.spec.ts -g "Focus survives|manual Pomodoro|a stopwatch|paused countdown" --workers=1 --reporter=list passed 8/8 on desktop and mobile Chromium emulation. No skips. Both restart cases use a disposable persistent directory, multiple browser launches and fixed local times. The five-minute countdown yielded 300 recovered seconds and no automatic credit. An earlier six-case run timed out twice because the Pomodoro radio was removed on selection. Clicking and asserting the replacement Manual button passed both cases. These results overlap.

## Selected Focus workspace on parent 92f43d3906ad1be3f0c38e72112bc908fd6cb692

Windows, Node 24.18.0. The first integration check found a nullable review type and three React render purity errors. Moved the clock sample into the profile adapter and reran typecheck and targeted ESLint successfully. npm run build and node scripts/check-budgets.mjs passed at 98.70 KiB initial JS, 12.50 KiB CSS and 91.97 KiB fonts gzip.

- node node_modules/@playwright/test/cli.js test profile-focus.spec.ts --workers=1 --reporter=list passed 2/2, zero skips. Both Chromium desktop and emulated mobile exercised the normal selected profile route, pause and reload, resume, navigation to History, simulated deadline recovery after reload, review preparation, reload, editing the prepared batch and explicit confirmation. History contained one added session. Original storage stayed unchanged. This supersedes the earlier two-case run before the edit-again assertion.
- This does not cover every timer interaction or prove a full browser restart with a live run.

## F-006 and F-007 on parent 9ac58c5f5a2f50f170b34787414ede24dee35c8f

Windows, Node 24.18.0. TypeScript and targeted ESLint passed. npm test -- profileReview profileModel focusBatch ReviewEditor FocusTimingForm --maxWorkers=2 passed 32/32 including in-progress UI components. node node_modules/@playwright/test/cli.js test -c tests/qa/profile-database.config.ts --reporter=list passed 24/24 with zero skips. Chromium, Firefox and WebKit each raced confirmations after reopening the frozen review. Each produced one session, one receipt and no remaining draft. Normal navigation is a separate gate.

## S-11 and S-16 on parent 2eaf363faa79eb416e016bdaa4a59d38ac2bfb25

Windows, Node 24.18.0. npm run typecheck, targeted ESLint, npm run build and node scripts/check-budgets.mjs passed. Initial JS 98.62 KiB, CSS 12.50 KiB and fonts 91.97 KiB gzip.

- node node_modules/@playwright/test/cli.js test profile-crash.spec.ts restart.spec.ts --workers=1 --reporter=list passed 16/16 with zero skips. Both desktop and mobile emulation exercised renderer termination and full browser termination (CDP Browser.crash in dedicated temporary user directories) during reset before commit and after commit before readback. After relaunch, the previous snapshot survived before commit. After commit the reset epoch advanced exactly once, with a single reset receipt. Original localStorage bytes matched in both cases. This does not simulate a physical power failure.

## S-10, S-11, S-13 and S-16 on parent ddb8964e51ac7e0b66fac1acd152dab9576fe1ff

Same Windows host, Node 24.18.0. No physical device or OS shutdown evidence.

- TypeScript, targeted ESLint and npm test -- src/storage/profileRescue.test.ts src/features/dataProtection/ProfileRescue.test.tsx --maxWorkers=1 passed (8/8). npm run build and node scripts/check-budgets.mjs passed (98.63 KiB JS, 12.50 KiB CSS, 91.97 KiB fonts gzip).
- node node_modules/@playwright/test/cli.js test profile-crash.spec.ts profile-recovery.spec.ts --workers=1 --reporter=list passed 12/12. CDP Page.crash interrupted the disposable Chromium renderer after put but before transaction completion, and after completion but before readback. Reopening in the same browser context showed the complete previous state or the single committed reset, respectively. The persistent Chromium restart suite is separate.
- Reused the archived v1.2.1 build with TALLY_LEGACY_ISOLATION_DIST and guarded-profile-isolation.config.ts -g "pre-existing legacy". Firefox and WebKit passed. Chromium did not emit the expected freeze signal on two attempts. With --project=chromium and an observed Debugger.paused event across the copy, the legacy writer resumed and passed Add, reopened repair and Clear (1/1). OS-level suspension is unverified.

- node node_modules/@playwright/test/cli.js test -c playwright.qa.config.ts profile-recovery.spec.ts -g "corrupt profile" --reporter=list passed 12/12 with no skips. Chromium, Firefox and WebKit at 320 and 1280 pixels verified exact downloaded text for the matching identity and no download option when identity was missing. The Chromium cases overlap the earlier run.

## S-03 and S-16 on parent 73afdc2bc9ab17924744ca4c1d548733b0938277

Windows, Node 24.18.0, npm 11.16.0. TypeScript and targeted ESLint passed. Zero skips.

- node node_modules/@playwright/test/cli.js test -c tests/qa/profile-database.config.ts --reporter=list passed 21/21 on all three engines combined, zero skips. This reruns the earlier 12 and adds simulated QuotaExceededError, abort after put success, and dropped completion in each engine. No physical disk exhaustion or forced OS shutdown was simulated.

## S-04 through S-12 and S-17 on parent 2003e9596e62a371af02f1f4502c8a099a56b0fa

Windows, Node 24.18.0, npm 11.16.0. Browser tests use fictional records. The original workspace continues to use its existing localStorage path.

- With VITEST_MAX_WORKERS=3, npm run check passed lint, types, 944/944 tests in 70 files, build, budgets (98.44 KiB initial JS, 12.50 KiB CSS and 91.97 KiB fonts gzip), 229 QA IDs and DM Sans. Zero skipped. This precedes the extra restart and transaction fault tests.
- Initial lint found 1,286 errors in the archived legacy build. Move the archived project outside the repository after building it and use the absolute dist path. No lint exclusions changed. A later test run exposed an extra group in the Dashboard accessibility tree. The profile disclosure now uses a button with aria-expanded. The focused rerun passed two tests with 65 filtered out before the full run.
- First browser pass had 15 successes and three narrow-screen overflow failures. The summary now stacks at 320px. The subsequent five-case Chromium narrow run passed. These attempts overlap later browser runs.

- The six-project profile-switch run initially passed 34/36. WebKit crashed twice navigating during the native theme reveal. A paired public route test passed while the profile test reproduced the crash. Two cancellation approaches still crashed. Using the immediate palette switch in WebKit passed the same theme journey at both widths (2/2).

- After updating comparison rechecks, theme sequencing and sample warnings, npm run check with VITEST_MAX_WORKERS=3 passed again. 944/944 tests, zero skips. Initial JS 98.54 KiB, CSS 12.50 KiB, fonts 91.97 KiB gzip.
- Playwright profile-recovery.spec.ts profile-sample.spec.ts restart.spec.ts --workers=1 initially passed 16/18. Chromium desktop and emulated mobile both disabled the stale sample control before the test could submit. An attempt to suppress events at the reader still hit the guard. Simulating quota on the writer's notification instead left the old control active. Both stale-tab cases passed and preserved only the manual Add. Both selected profile restart cases also passed after checking visible History rows on reopen.

- node node_modules/@playwright/test/cli.js test -c playwright.qa.config.ts profile-switch.spec.ts profile-sample.spec.ts profile-recovery.spec.ts --workers=2 --reporter=list passed 59/66 with seven Firefox failures, zero skips. The single-worker rerun of the combined 320px review journey reached its final assertions but Playwright timed out during the run. The trace showed multiple seconds each for browser page creation, navigation, audit evaluations and teardown. Split the axe and width checks into an independent journey while preserving all checks and the 30-second timeout. Use one worker here.

- The single-worker --last-failed run passed 5/7 with timeouts in the combined narrow journey and stale sample at desktop. After splitting the audit, playwright.qa.config.ts profile-switch.spec.ts profile-sample.spec.ts --project=firefox-320 --project=firefox-1280 -g "expanded profile|review, select|stale tab" passed 6/6. All previously failing scenarios have passing reruns. These overlapping attempts are not a clean full run.

## S-12 and S-13 · copy on parent a50359a4290a6b8b4afec1c60da4606788d7ae7d

Windows, Node 24.18.0, npm 11.16.0. TypeScript and targeted ESLint passed. Run node node_modules/@playwright/test/cli.js test -c tests/qa/NAME.config.ts --reporter=list with each name below. Zero skips.

- profile-database passed 12/12. Includes the three earlier profile races. Preview changes cannot alter the sealed data, and new legacy Focus or recovery data blocks adoption.
- authority-copy passed 18/18 including interruption and a changing legacy source.
- guarded-profile-isolation with --grep "pre-existing legacy" passed 3/3. Chromium, Firefox and WebKit each opened the old app before copying. Native Add, reopen, repair and Clear preserved the v2 profile. This does not simulate OS suspension or site-wide data deletion.
- Reproduction used git archive of src, public, index.html, package.json, vite.config.ts and tsconfig.json at 24e5a4f3eef8b551018aec0ab643b629047e5dfb under .vite/legacy-24e5a4f-isolation. With VITE_BASE=/qa-legacy/ run node node_modules/vite/bin/vite.js build .vite/legacy-24e5a4f-isolation --config .vite/legacy-24e5a4f-isolation/vite.config.ts and set TALLY_LEGACY_ISOLATION_DIST to its absolute dist folder. Entry JS SHA-256 17EE4A31E6C26FC968A37D7818CAEB2DD4B6D8F441771748C3C782B467918616.

## S-02 · shared profile on parent 4f717fa63faefc09baba3740c4cac5f5d3f7789a

Same Windows and Node environment. No change to normal boot.

- PowerShell `$env:VITEST_MAX_WORKERS='3'; npm run check` passed lint, typecheck, all 935 tests in 68 files (zero failures or skips), production build, budgets, QA IDs and font verification. Gzip sizes stayed at 96.73 KiB JS, 12.41 KiB CSS and 91.97 KiB fonts. The focused model run below overlaps these totals.

- npm test -- src/storage/profileModel.test.ts src/storage/studyAuthorityModel.test.ts --maxWorkers=2 passed 9/9. npm run typecheck passed.
- node node_modules/@playwright/test/cli.js test -c tests/qa/profile-database.config.ts --reporter=list passed 3/3 with no skips. Chromium, Firefox and WebKit exercised competing manual Add and recovered countdown, a fresh explicit action after conflict, reload, uncredited review, reset and stale tab refusal. A full process crash and the old app are separate gates.

## S-03 · exact readback on parent fee1c29ca057739f08e19b802c884bde9ec29953

Same baseline environment. npm run typecheck and targeted ESLint passed. npm test -- src/storage/studyAuthorityModel.test.ts passed 6/6. The roadmap checker counted 12/118.

Using node node_modules/@playwright/test/cli.js test -c tests/qa/NAME.config.ts --reporter=list with the named configurations below, no skips.

- study-authority passed 24/24 including the mismatched command after lost acknowledgement.
- real-editor-authority passed 2/3. Firefox timed out at page.goto before the first editor opened. Its Add case passed in the combined run.
- authority-editors passed 26/27. Firefox timed out on the theme peer rollback case. A separate run with --project=firefox --grep "peer stale or aborted" --output=test-results/theme-recheck passed 1/1 in 4.8 seconds. Retain this limitation pending the next full run.

## Baseline · 2eddf9d1226b8f2977ae164646bff69058dd2312

Windows, PowerShell, Node 24.18.0 per .nvmrc, npm 11.16.0. Both manifests identify 1.3.0. Fetched origin and inspected remote heads and tags. No prior completion branch. Tracked files clean.

- `npm ci --no-audit --no-fund` installed 243 packages. npm reported a whatwg-encoding deprecation. `npm ls --depth=0` resolved direct dependencies.
- Run `npm run check` and the Playwright gates before attributing results to this revision. Desktop and touch emulation do not establish physical device behavior.

- npm run check passed lint and typecheck. Default Vitest parallelism produced 915 passes and 16 failures including 5-second timeouts. Retest with npm test -- --maxWorkers=3.
- npm run build, check:budgets, check:qa-ids (229 IDs) and check:fonts passed independently. Gzip JS 96.73 KiB, CSS 12.41 KiB, fonts 91.97 KiB.
- npm run test:e2e -- core-gate.spec.ts --workers=2 --reporter=list passed 16/16, no skips. Chromium 1280x720 and 320x640 touch emulation, both themes. Full browser restart tracked separately.
- npm test -- --maxWorkers=3 passed all 931 tests in 67 files, zero skips. No timeout or assertion changes. This rerun overlaps the first run.
- npm run test:e2e -- restart.spec.ts weekly-comparison.spec.ts --workers=2 --reporter=list passed 24/24, zero skips, including persistent Chromium profiles and local midnight.

## S-01 · Study candidate discovery

Parent 8802e61a3e41b59def0d11c8dea10935c4ae743f. Same Windows environment. Disposable test profiles only.

- npm run typecheck, ESLint on the five changed TypeScript files and npm test -- src/storage/studyAuthorityModel.test.ts passed (5/5).
- node node_modules/@playwright/test/cli.js test -c tests/qa/authority-copy.config.ts --reporter=list passed 18/18 across Chromium, Firefox and WebKit. The first launch overlapped the Study server and Vite refused its lock before any cases ran. Run these configurations sequentially.

- node node_modules/@playwright/test/cli.js test -c tests/qa/study-authority.config.ts --reporter=list passed 24/24, zero skips. Eight cases per engine in Chromium, Firefox and WebKit, including absent database inventory, foreign rows, lost acknowledgement, abort, racing writes and stale reset.

### Incomplete review recovery on 8c0f312a040fd086932fdd8d25d3f8607104efdf

Windows, Node 24.18.0. npm run typecheck, targeted ESLint, npm test -- profileReview profileModel ReviewEditor --maxWorkers=2 (17 passed), npm run build and node scripts/check-budgets.mjs passed (98.71 KiB initial JS). Playwright test profile-focus.spec.ts restart.spec.ts -g "Focus survives|manual Pomodoro|a stopwatch|paused countdown" --workers=1 --reporter=list passed 7 of 8. Chromium mobile reached the 90s timeout checking History. The unchanged restart.spec.ts -g "paused countdown" --project=chromium-mobile --workers=1 retry passed in 53.6s. No skips. Full Chromium restart recovered the incomplete subject without History credit. No claim of physical device coverage.

### Dashboard countdown and settings on 5c8deee300d8dca68c7c9471e342f59747ce11b1

Windows, Node 24.18.0. npm test -- focus profile --maxWorkers=2 passed 198. After subject cleanup npm run typecheck, targeted ESLint and npm test -- profileModel FocusSubjectPicker FocusSurface focusSound --maxWorkers=2 passed (21 tests in three matched files, overlapping). npm run build and node scripts/check-budgets.mjs passed at 98.72 KiB JS, 12.50 KiB CSS and 91.97 KiB fonts. Playwright's synchronous check action reported two failures during asynchronous checkbox persistence. Clicking then expecting checked and rechecking the saved setting after reload passed both layouts. Final Playwright test profile-focus.spec.ts --workers=1 --reporter=list passed 14/14 Chromium, no skips. Actual speaker output and the new features on Firefox and WebKit remain unverified.

### Temporary session on 8929aa8c45058a2772f8405cf529e6a9c368c9a5

Windows Node 24.18.0. npm run typecheck, targeted ESLint, npm run build and node scripts/check-budgets.mjs passed (98.72 KiB JS). Playwright test profile-temporary.spec.ts --workers=1 --reporter=list passed 8/8 Chromium desktop and mobile, no skips. Injected quota errors before put. Verified explicit consent, warning during navigation, no credit, loss on reload, Retry with persistence, a competing start before consent and resubmission of the original pause after a 31-minute wall clock jump. No physical device or power-loss claim.

### Reset scope on 29cee2e3e0b300d5c60ca706f8d4af5fc2db4fe2

Windows Node 24.18.0. npm run typecheck, targeted ESLint, npm run build and node scripts/check-budgets.mjs passed at 98.79 KiB JS. Playwright test profile-focus.spec.ts profile-sample.spec.ts -g "during reset|after reset|pinned custom" --workers=1 passed 6/6 Chromium. After final count wording, Playwright test -c playwright.qa.config.ts profile-focus.spec.ts profile-temporary.spec.ts -g "during reset|saved timer appearing|Dashboard starts|subject suggestions" --reporter=list passed 24/24, zero skips, Chromium, Firefox and WebKit each at 320 and 1280. The suite includes same-tab timer completion while confirming reset, competing starts, double-click and preference reload, and manual subject selection. No physical hardware claim.

### Shared receipt rescue on ab1ec916358487b1f0f24a1d3e8deee72d68c952

Windows Node 24.18.0. Reproduced null output after a real model mutation with a shared stamp (1 failed of 3). npm test -- profileRescue --maxWorkers=1 passed all 9 after the fix. Typecheck, targeted ESLint, build and size budgets passed. Playwright test -c playwright.qa.config.ts profile-recovery.spec.ts -g "corrupt profile" --reporter=list passed 12/12 with no skips. Chromium, Firefox and WebKit at 320 and 1280 verified exact rescue download for the selected identity, refusal for unknown identity and unchanged damaged rows.

### Selected profile JSON on e9cf5a50ddddbe369ce78add733ac420adf66a95

Windows Node 24.18.0. First round-trip run rejected pending reviews because a portable file has no device receipts. Separate validation now keeps that database invariant. npm test -- profileBackup profileModel profileReview backupEnvelope --maxWorkers=2 passed 29/29. A fixture used the wrong clock kind and was corrected to recovery. The profileBackup suite passed again. Typecheck, targeted ESLint, production build and budgets passed (98.81 KiB JS). Playwright test profile-backup.spec.ts --workers=1 --reporter=list passed 6/6 Chromium desktop/mobile with running and paused exclusions, offline-only download behavior and cross-tab refusal. No skips. This does not verify restore.

### Reminder tracking and persistence on 6e5e31de594874517015b81fbb7bb455d82af54b

Windows Node 24.18.0. Profile backup QA passed 18/18 on three engines at 320/1280. npm test -- backup profile --maxWorkers=2 passed 182. A timing regression during lint cleanup was caught by BackupReminder.test.tsx. Switched to a subscription for the elapsed-time decision. The overlapping backupReminder and backupActivity subset passed 29/29 after the change. Typecheck, targeted ESLint, production build and budgets passed, JS 98.81 KiB. Chromium profile-backup passed 8/8. Cross-engine profile-reminders and persistence checks passed 11/12. WebKit desktop opt-out failed intermittently (1/2 repeat passed). The test advanced six simulated days during startup, including the real profile reader's four-second timeout. Wait for the confirmed comparison before advancing.

Updated Playwright test -c playwright.qa.config.ts profile-reminders.spec.ts --project=webkit-1280 --repeat-each=3 --reporter=list passed all three runs with no skips.

### Exploration review draft after cc1fccf881f7af09c9f1a5f744b49a273b0439cb

Node checked seven X headings and recomputed pilot and stress-model log and transfer bytes using the stated formulas. No vendor pricing, accounts or infrastructure were used. No runtime credit.

Opus reviewed 25728097c661f5381cfcee8f0b561d6a0ce61010 against all seven exploration gates and confirmed the cost arithmetic. Clarified account metadata, collaboration dependencies and limits on modeled traffic. No service integration or pricing verification.

### Restore increment after 48ca509146e856bf656ea315679a64bb85ac5c21

Windows, Node 24, disposable profiles. The targeted Vitest run covering restoreProjection, restoreTransaction, profileModel, profileReview, profileBackup, studyAuthorityModel, ProfileUndo and Help passed 58 tests on the working tree. TypeScript and scoped ESLint passed. The first Playwright QA run of profile-restore and profile-restore-fault passed 29/30. The second-restore quota case hit the Firefox 320 time limit. The five Firefox 320 cases passed on rerun after the reload fix. Four Chromium backup keyboard and axe cases passed. Full-process interruption testing found that immediate notification could unmount Undo before reload. Deferred publication until reload. All four profile-restore-crash cases passed on Chromium desktop after correction. Tests used the integrated working tree, including concurrent feature edits. No physical-device or non-Chromium crash claim.

### Help and walkthrough following 8ae11edb8071a17fc7d29b3c5a925b226af0b431

Windows, Node 24. Playwright help.spec.ts passed on Chromium desktop and 320 and Firefox 320. Tests include the three study routes, simulated module failure and axe on the opened panel. The integrated working tree passed lint and typecheck. The broader Vitest run passed 1,138 tests and failed one History format assertion unrelated to Help. The initial chunk exceeded 100 KiB during integration. Moving About into an on-demand chunk brought JS to 98.81 KiB in the Firefox retest build. No change to budgets.

### Study tools on e1aa2b04c67b4cb875186cc0478ab7fd8994cd67 plus integration changes

Chromium desktop and Firefox 320 passed the four profile-tools.spec.ts cases for simulation without writes, planning, progress and compact layout. Playwright QA Chromium 320/1280 passed eight cases in help.spec.ts and profile-tools-a11y.spec.ts including both themes, keyboard and axe. The History default duration test was corrected to the existing exact 1 h 30 min text. HistoryFormats, Reports and Preferences filters passed 40 tests. Dashboard F6-11 then found the new disclosure conflicted with the no-collapse requirement. Inline context and opt-out passed all 68 Dashboard tests. These are overlapping working-tree runs. No real phone or spoken assistive technology claim.

Recheck with VITEST_MAX_WORKERS=2 and npm run check passed lint, tsc, 1,145/1,145 tests (98 files, including four incoming FocusEstimate tests), production build, budgets (JS 99.04 KiB, CSS 11.44 KiB, fonts 91.97 KiB gzip), 229 QA IDs and DM Sans verification. FocusEstimate was unmounted and is reserved for the following increment.

### Pomodoro policy and estimate, based on a7ecb10cbb917dc55a52f1967f4a035d56cb8303

Windows, npm run typecheck and targeted ESLint passed before the WebKit opener fix. Production build and check-budgets passed after it (99.04 KiB JS). Playwright QA profile-focus -g Pomodoro with one worker passed 2/2 chromium-1280 and 2/2 firefox-320. WebKit-320 passed manual waiting but failed focus return after Escape. Explicitly focusing the activated workspace button fixed the failing case on rerun (1/1). No physical device or screen-reader claim.

### Focus credit and Undo expiry

Windows on ecb168f50cbf693e8fa07c2f621738130145c5f4 plus pending changes. The targeted Vitest run of focusCredits, reviewRestoreCredit, profileModel, profileBackup, restore*, ProfileRestore and PresetManager passed 79/79. After adding subset and disjoint ownership cases, reviewRestoreCredit alone passed 11/11. These totals overlap. jsdom reported unsupported navigation on successful restore. Playwright QA chromium-1280 profile-undo-expiry and profile-mini passed 6/6 serially, including a 320px phone viewport. The five Undo cases include deadline, quota and boot to History. Build and budgets passed at 99.05 KiB initial JS.

### Reports and confidence, based on 09ecebfa1e40efb93400a1dd2f6476de65f68d38

Targeted Vitest studyReports and Reports passed 25/25. Typecheck and targeted ESLint passed. Playwright QA profile-reports chromium-1280 initially failed the History minutes label (75 min was expected in hours). Corrected the History assertion and used keyboard activation on ratings. Both cases passed on rerun. They move a record across a local year boundary and recalculate confidence after an add, edit and delete. This does not cover all engines.

### Planning and Focus integration after baf685baa4643e83df0113ce44143e031e980090

Windows, one Playwright worker, QA chromium-1280. Planning domain and component Vitest passed 38/38. The profile-plan journeys passed 2/2, checking moved blocks, missed work, restored schedules, manual dates and untouched History. The blocked audio Focus test also passed after waiting for the asynchronous preference update.

### Focus acceptance coverage at planning tip 0a6b8470c632c613a28925652e963fe81f753301

Windows, playwright.qa.config.ts, chromium-1280 with one worker. The first focus-acceptance run passed 13 of 19. After correcting overlapping preset rows, suggestion collapse, test clock synchronization and input selectors, 17 of 19 passed. Both remaining journeys needed an explicit confidence selection. FT-03 and FT-12 passed on rerun alongside FT-15 (two tabs and a persistent browser restart) and FT-20 (reset collision), 4/4. FT-13 queue boundary passed at 19, 20 and 21 using synthetic pending reviews on real timer receipts. FT-16 phone coverage passed in the earlier expiry batch. FT-18 audio denial passed with the planning batch. No combined total or full matrix claim. TypeScript, targeted lint and QA ID reconciliation passed. The 20 FT IDs are traceability evidence, separate from the 229 original IDs.

### Selected-profile receipts and retries, based on 81f9ead3674ea9ab71e2a1a7c8f8b19416c8caf2

Playwright QA, Windows, one worker. FT-15 persistent two-tab race and FT-16 mini timer passed 4/4 on firefox-320 and webkit-320. The first receipt run passed 2/9 with duplicate visible/live-region text selectors and a Firefox timeout. Targeting the visible and spoken messages separately, profile-receipts and profile-temporary filtered by "Focus readback|failed pause" passed 15/15 across chromium-1280, firefox-320 and webkit-320. Verified a lost completion event by exact readback, rejected wrong token and wrong timer, and withdrew Retry after a peer write. The original profile was left untouched.

### Receipt window and preference consistency after 3e9c64e24a10452d26e66ad6cf7b5f7c8775365a

Windows. npm run check passed ESLint, TypeScript, Vitest 1,221/1,221 across 103 files, production build, budgets (99.37 KiB initial JS), 229 original and 20 Focus mappings and fonts at the integration checkpoint. jsdom warned that it could not reload. The subsequent ProfileRestore test now spies on reload and verifies both outcomes. That test file and profileReceiptWindow passed 14/14. WorkspaceRestore, restoreTransaction, profileBackup and profileModel passed 32/32 after correcting the Undo reminder toggle for profiles without workspace preferences. Subsequent typecheck and targeted lint passed. The real profile-workspace-restore flow passed chromium-1280. These are overlapping runs.

### Appearance and report verification after 1c81f95041a1a42f52a10655af95976fe3c04296

Windows, Playwright QA, one worker. profile-appearance and profile-progress passed 6/6 on Chromium at 320 and 1280, then 6/6 on Firefox and WebKit at 320. These runs predate the additional celebration assertion. Checked saved formats, density, theme, the unchanged selected and legacy records after appearance reset, opt-outs and the private preview. The DailyStudyActivityFormats test initially checked a closed disclosure. After awaiting the opened region, the targeted vitest run covering DailyStudyActivityFormats, engagement, HistoryFormats and App passed 45/45. profile-reports, profile-plan and profile-workspace-restore passed 10/10 on Firefox and WebKit at 320, including applied workspace choices and Undo. V15-003 through V15-008 credited after independent review against their acceptance columns. Forecast estimates use domain and component evidence, with a real-app baseline and simulator persistence checks.

### Private progress and keyboard focus on 09089537b9739056540f0b8376aedd4c497b3070 plus working changes

Windows, Node 24, Playwright QA, one worker. profile-progress and profile-recap passed 8/8 Chromium 320 and 1280 and 8/8 Firefox and WebKit 320. After adding stale-source suppression, the Chromium public.spec, profile-offline and profile-recap run passed 26/28. Two tests looked inside the panel for a workspace alert. After correcting the locator, the competing-write, delayed About and selected-profile offline cases passed 12/12 across those four projects. The selected profile stayed open during disconnected navigation and a History save with no observed HTTP or WebSocket attempts. These are overlapping runs on emulated viewports. No cold-launch or physical device claim. Vitest engagement, engagement domain and home passed 28/28. Typecheck, targeted ESLint and build passed. Initial gzip JS 99.44 KiB, CSS 11.44 KiB, fonts 91.97 KiB.

Q-016. Playwright test -c tests/qa/offline-assurance.config.ts -g "already-open" passed 4/4 on Chromium desktop and mobile emulation, Firefox desktop and WebKit desktop. Exact CSV and retained storage verified. README discloses the unsupported launch and reload cases. No rerun of the historical launch diagnostics.

### Legacy reset checks after 94e57ab471f91a78e2e3227b979758b73385627e

Windows, Node 24.18.0, production preview. Playwright profile-switch passed 33/33 on chromium-1280, firefox-320 and webkit-320. Pending reset tests cover preview, creation and activation, including retry after reload. Vitest legacyCopy passed 5/5 including denied reads and a marker arriving during initialization. Enlarged text and the three marker tests passed 8/8 on Chromium and WebKit 320 and 8/8 on Chromium 1280 and Firefox 320, overlapping the above. The text test resizes to 320 and doubles authored text sizes. Manual zoom and spoken output still need review.

TALLY_S0_SPIKE=1 Playwright QA focus-idb-spike, one worker, 1280 projects. Chromium, Firefox and WebKit each passed 21/21 on the prior build at 94e57ab, including 20 trials of 1,000 increments per engine. This tests the isolated IndexedDB fallback only. The Web Locks approach remains ineligible.

### Staged adoption after 525be0f264f31d08ed1bc44ef2c15662a44efaac

The preceding Windows npm run check passed lint, typecheck, 1,233 tests in 106 files, build, budgets, QA identifiers and fonts. The run overlapped development and is not a final integrated result. Staged copy implementation passed profile-switch and the first two profile-pending-copy cases on Chromium 1280 (13/13), Firefox 320 and WebKit 320 (26/26). Dedicated legacy-copy through tests/qa/profile-database.config.ts passed 9/9 across the three engines. After refining the recovery messages, targeted ESLint and typecheck passed, and Vitest legacyCopy passed 5/5.

Final profile-pending-copy rerun on chromium-1280, firefox-320 and webkit-320 passed 9/9 including forced direct selection. Test groups overlap. No claim about legacy OS-suspended tabs.

### Gallery at 799405ceff15e98497185405d947f0698ba757d7

Playwright test -c tests/qa/gallery.config.ts --workers=1 passed 8/8. Validated all 24 unique gallery links against PNGs and widths (1280 or 320). Local Chromium production preview with fictional records, no physical-device claim. Regenerate on visible changes.

### Promotion quota failure on 7489d90ba63a67d395bf78749a5a3526f4adf87b plus Focus working changes

Playwright QA profile-pending-copy -g "quota failure during promotion" passed at 320 in Chromium, Firefox and WebKit. Throwing QuotaExceededError on the second put preserved the original and isolated candidate, with no selection. A fresh preview and confirmation succeeded after reload.

### Focus after cee2549d4eab2aa29bcf3ef5c64964ba5570e1cf

Windows, Node 24, production preview with one Playwright QA worker. Initial focus-acceptance ran 58/60 across Chromium 1280 and Firefox and WebKit 320. WebKit FT-03 and FT-05 exposed dropped input while busy. Disabled those controls until ready. The follow-up at 320 in all engines found the mini test reloading before Start persisted. Awaiting enabled Pause protects that precondition. AF-08, mini, review discard, failed pause and related tests then passed 39/42. FT-07 locators also matched the new phase announcement. After selecting the exact visible labels, FT-04, FT-05, FT-07 and profile-builtins passed 15/15 across Chromium, Firefox and WebKit at 320. These runs overlap. Typecheck and ESLint passed, Vitest passed 116/116 in 13 files and timingBackup passed 7/7 separately. Gzip JS 99.50 KiB, CSS 11.44 KiB and fonts 91.97 KiB. Screen-reader playback and physical devices unverified.

### Q-022 diagnostic after d00001e9fcb47bfded50b8ecb015917a9eb0086d

Run Playwright test -c tests/qa/profile-performance.config.ts --workers=1 after npm run build. Three engines each verified all 1,499 fictional History rows after navigation at 1280 and 320. The first local run took 484/393 ms in Chromium, 627/500 ms in Firefox and 701/634 ms in WebKit from click to the second animation frame. Chromium observed long tasks of 86 ms at desktop and 54 and 150 ms at phone width. The other engines did not expose Long Tasks. These are single samples, not INP or device measurements.

An experiment replacing five SVG circles per row with up to two paths passed 43 History tests. A later sample with simultaneous Focus changes took 363/524, 540/408 and 869/482 ms respectively. Mixed results do not establish an improvement. The experiment was removed. The 16.6 ms goal remains unmet. Native Find and physical scroll checks remain prerequisites for the separate content-visibility candidate.

### AF-08 after 3aa5b365c059d0a14bec6370e3054a583f604579

Playwright QA profile-timing-break initially passed 3/6. A waiting phase shows Start break while retaining the completed phase label. Moved the Short break assertion after explicit start and checked the waiting control and round before it. Rerun passed 6/6 on chromium-1280, firefox-320 and webkit-320. Paused edits retain elapsed time, wait through reload and apply to the following focus round. Final-round override is unavailable with an accessible description.

### Preflight Undo after 1d841c119b194037086efd3dee8eb583da888af0

Windows with VITEST_MAX_WORKERS=2, npm run check passed 1,249 tests in 107 files, lint, typecheck, build, budgets, QA IDs and font checks. This checkpoint predates the new restore assertions and overlapped separate work. It is not release evidence.

A new test reproduced a displaced review whose entry ID would conflict with an incoming pending review during Undo. It failed before the fix. After adding the reverse projection, Vitest restoreProjection, restoreTransaction, reviewRestoreCredit and timingBackup passed 37/37. Typecheck and targeted ESLint passed. The validation checks all retained reviews together before offering Restore and before commit.

At parent 97c782fbdcbef8c51c5e0eaf2d0cfcf06231055e plus DP-24/36 edits, Playwright QA with one worker on chromium-1280, firefox-320 and webkit-320 passed profile-backup, profile-invalid-backup, profile-restore.spec and profile-restore-fault (33/33, isolated Vite build), then profile-persist (3/3, dist). No skips. Production entry JS 99.43 KiB gzip, CSS 11.44, fonts 91.97. The earlier npm run check passed 1,249 tests before this increment.

DP-11 on parent 111e720a1e117a646264364bebc912ad238ec40a plus capacity changes. Vitest restoreCapacity and ProfileRestore passed 17/17. Playwright QA profile-capacity and profile-restore-large passed 12/12 on chromium-1280, firefox-320 and webkit-320 with one worker. Vite and asset budgets passed. Origin estimates are advisory. Tests use injected quota failures, not physical disk exhaustion.

Parent af30ff6d9b0dfd4f7cba7b679bc6cfeca2b7fa00 with writer protection. node scripts/check-profile-writer.mjs passed against 111e720. Typecheck, scoped lint and 29 Vitest checks passed. Playwright QA profile-writer-floor, profile-restore.spec and profile-undo-expiry on chromium-1280, firefox-320 and webkit-320 had 25 passes and 2 WebKit failures from premature reload cancelling the database import. Added a visible Undo assertion before reloading. WebKit profile-undo-expiry --repeat-each=2 then passed 10/10. No skips.

B-015 on parent 782e9e2d8d7753f155524a47ecbde1beb629f01c. node scripts/check-qa-ids.mjs verifies DP-01 through DP-43 once per document alongside 229 original IDs and 20 Focus cases. Mapping does not imply execution. Capacity evidence is recorded under DP-11.

Parent 22ac1ea3b7fcc07bec6d4d779b7bc6b4fd2992c0 plus main cad5b59 navigation changes. Vitest src/app src/ui src/features/home 96 passed. Playwright portfolio-navbar and shell.spec on chromium-desktop and chromium-mobile 52 passed, zero skips. Production entry 99.43 KiB gzip. Focus fixture expectations updated, separate fixture run outstanding.

Parent 515cf9606b89b32fcc82bffd9f5f048e029eab7f. Playwright QA chromium-1280, firefox-320, webkit-320 with one worker. System, both density cases and profile-preferences-fault passed on all three. The expanded Reset appearance journey timed out on all three at Pomodoro setup before the required transition choice. Choosing Manual fixed the journey on chromium-1280. Enlarged text uses CSS simulation. No physical-device claim.

Parent ee8c1f4b7c2401c55d2b41557f2cb5ce094ff476. QA with one worker on chromium-1280, firefox-320 and webkit-320, profile-activity-boundary, profile-revision-exam, profile-restore-reviews and profile-appearance reset case passed 12/12. Corrected a test that checked for the Dashboard profile control on Study tools. Vite budgets passed at 99.51 KiB entry JS gzip. DailyStudyActivityFormats, workspace and BackupReminder targeted Vitest run passed 16/16. Reports empty period text and keyboard regression passed. Manual screen-reader evidence remains open.

Parent ec641a40f62192f4e188db76e6fecd0c5e79b96c. Playwright QA chromium-1280, firefox-320 and webkit-320, one worker. profile-revision-preferences, FT-02/03, Dashboard starts one and subject suggestions passed 15/15, no skips. This covers fullscreen denial. Native fullscreen success is a separate test.

Parent 0bb76ed3651e0e437b18ca730668f49baa9a24fd. profile-focus-destination, profile-focus-subject and profile-reset-integrity passed 4/4 chromium-desktop plus 8/8 firefox-320 and webkit-320. All three reported native Fullscreen API. Abort and successful retry protected the original and cleared only the selected row. F-013 keyboard focus return verified with two component cases and Chromium native exit.

Additional Chromium checks on parent 0bb76ed3651e0e437b18ca730668f49baa9a24fd. profile-review-fault passed. profile-focus-permissions initially failed to await the asynchronous checkbox setting in two cases, then passed 3/3 after clicking and waiting for the checked state. Native audio scheduling was observed without claiming physical audibility. Typecheck and scoped ESLint passed. Entry JS 99.51 KiB gzip.

On cb6a94ad254428cd6408104a1a60335ab074d7f5, profile-focus-destination and profile-review-fault passed on Firefox and WebKit at 320px. QA selected 10 tests with profile-focus-permissions, 7 passed and 3 WebKit instrumentation failures (missing OscillatorNode). WebKit exposes neither AudioContext constructor. Added explicit unavailable-state verification there and reran profile-focus-permissions on webkit-320, 3/3 passed. Chromium and Firefox scheduled actual oscillator starts. Physical audio output not checked. Playwright QA profile-focus-return, profile-focus-rounding and profile-review-limit chromium-1280 passed 9/9 with one worker.

## Competition build on parent 061f946007ce6557ab197cd6a745af6d15870d37

Windows, Node 24.18.0, fictional profiles and one Playwright worker. Before the draft change the targeted Firefox and WebKit 320px suite passed 36/36 (rounding, review limit, fullscreen return, temporary mode, FT-10 to FT-12 and FT-20). After integration:

- VITEST_MAX_WORKERS=2 npm run check passed. 114 files, 1,296 tests, no failures or skips. ESLint, TypeScript, production build, QA IDs and font verification passed. Gzip JS 99.51/100 KiB, CSS 11.44/20, fonts 91.97/100.
- playwright.qa.config.ts core-gate and profile-review-draft at chromium-1280 and chromium-320 passed 18/18. Two themes, accessibility checks, recovery and unsaved navigation followed by explicit save and reload.
- Expanded intermediate chart checks after editing. playwright.config.ts core-gate, rehearsal and restart filtered to F1 F2, keyboard rehearsal, F2-05, F2-07 and F3-11 passed 12/12 across both Chromium projects. Reopen tests use disposable Chromium browser profiles. No physical phone claim.
- profile-restore-reviews, profile-review-fault and profile-review-limit passed 3/3 on chromium-desktop. Updated test and ledger scripts passed targeted ESLint and npm run typecheck. Runs overlap and are reported separately.

Application and competition tests pushed at 9cb6961de4b01e3543d723061b33cdbe2b43f0d4. Remote SHA matched. The following documentation and ledger update preserves the checked runtime. The gallery labels earlier local captures. The 2:45 walkthrough is a script only.
