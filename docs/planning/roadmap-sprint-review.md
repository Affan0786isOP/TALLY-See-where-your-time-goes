# Tally sprint review · 19 December 2026

The original review was compiled at `cbcbc67`; later entries pin evidence to their own code. Start with the [current branch checkpoint](roadmap-sprint-checkpoint.md) for enabled work, experiments and open gates. [Live branch](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/tree/v1.3.0-roadmap-sprint) · [Work plan](roadmap-sprint-2026-12-19.md) · [Prioritized improvements](roadmap-sprint-improvements.md) · [Run checks](roadmap-sprint-checkpoint.md)

## Working in the app on this branch

- Dashboard downloads all confirmed sessions as CSV; History downloads only the displayed matches in visible order. Invalid dates, zero matches, partial reads and conflicting records do not produce wider exports. Another tab's detected edit or clear requires reload, without changing the view or draft. This is a best-effort read guard, not a write lock.
- Download happens only on explicit click; no upload, study write or backup-status change. CSV uses UTF-8 with BOM and comma-separated rows. See the [spreadsheet guide](../csv-import.md); LibreOffice Calc's tested imports kept formula-like values inert but auto-typing can turn numeric-looking labels into numbers or dates. Excel, Sheets and Numbers remain unverified.

## Decisions and assumptions

| Decision | Reason and boundary |
| --- | --- |
| One review branch from private v1.2.1 main `24e5a4f` | Keep existing production, IAIB evidence, repository visibility and main untouched. No Actions checks, release or submission initiated. |
| Available subagents after the requested Astra 6.3 launches were rejected | Affan authorized the fallback. Keep parallel slices separate and independently review evidence before committing. |
| Focus first; one isolated IndexedDB store for timer state | Exclusive Web Locks with localStorage are not enough to ensure fresh reads in Firefox or WebKit. Keep existing study records separate; scope the result to Focus-only transactions. |
| Explicit temporary timer and known-empty evidence | An unreadable or changing store is not empty. Require consent, keep the refresh warning, and never report a pending review as saved. Engine, view and controller are isolated, not a routed persistent app feature. |
| Fail closed on uncertain shared study writes | Two real old forms could both acknowledge while one row disappeared. A verified receipt is required in the new fixture; unconfirmed outcomes are not retried. A real old v1.2.1 tab ignores a new receipt and writer marker. A fresh candidate can detect some changes, not undo them. |
| Inline backup summary, read-only restore preview | Show only confirmed counts and timer/review exclusions. Current recognized file framing is not restore eligibility. Interpret the 5 MB cap as decimal 5,000,000 bytes. Reject a whole invalid list, give bounded non-identifying diagnostics, and strip bookkeeping. |
| Recheck restore intent and Undo evidence | A newer request, source or profile change invalidates a preview. No Undo after an ordinary edit or the original seven-day deadline. Preserve unresolved recovery slots past expiry, never infer absence on read failure, and never permit a preview helper to authorize a write. |
| Small later features after storage gates | First compare adjacent seven-day windows; then a manual revision-log shortcut and optional compact spacing, not predictions or lower tap targets. No accounts, cloud, telemetry, SEO, or release scope added. |

## Evidence and limits

- **App CSV**: 72 checks passed across Chromium, Firefox and WebKit at 320 px and desktop. Desktop-width and phone-width are emulation here, not a physical phone.
- **Local source checks**: 747 unit/component tests in 49 files, lint, type checks, production build, asset budgets, QA IDs and fonts; later opt-in browser fixtures separately linted and typechecked. This is not a green hosted Actions run.
- **Focus**: 63 Focus-only transaction cases and 9 typed-run cases across three engines; one admitted run, pause/reload/resume and corrupt-state refusal. No actual study-history writes from the timer.
- **Baseline study writes**: 33/36 tests passed; the three failures demonstrate lost acknowledged writes. Mixed real legacy behavior confirmed in six checks. The latest guarded Add passes 12 browser cases on fictional dedicated storage with one accepted writer and retained draft, not on existing production study keys or uncooperative older tabs.
- **Restore and Undo**: isolated views, parsing and eligibility checks; no live backup download, save, restore, rollback or migration. Production, physical phones and native Excel/Sheets/Numbers imports remain unchecked.

## Still open

Finish the ordinary-save mitigation for observed cross-tab changes, preserving dirty drafts. It is not the simultaneous-write fix. Define and test the actual app's editor-open generation, retry fencing across reload, reset/repair and legacy transition before enabling real shared timer-to-history writes or Restore/Undo. Continue with reversible improvements, not a merge, release or submission.

## Updates after the original review

- [CSV stale-tab protection](roadmap-sprint-csv-stale-guard.md) remains separate from write atomicity. The [observed-save](roadmap-sprint-observed-save-guard.md), [public-theme/reset](roadmap-sprint-observed-public-and-reset.md), and [recovery retry](roadmap-sprint-observed-backup-retry.md) guards all refuse known outdated operations without automatic reload or data removal. The simultaneous real-form gate still failed: 27/36 after the ordinary-save mitigation in a finite rerun, not a statistical regression comparison to the earlier 33/36.
- [Candidate profile isolation](roadmap-sprint-profile-isolation.md) passed in three engines against actual legacy Add/Clear using separate fictional namespaces on the same origin. [Versioned rollout](roadmap-sprint-profile-rollout.md) remains a proposal with an explicitly reviewed copy/import. No public profile migration or default write path was enabled.
- [Backup reminder eligibility](roadmap-sprint-backup-reminder-eligibility.md) requires both ten accepted sessions and thirty elapsed 24-hour days from verified first use or JSON backup start. It does not write or schedule anything. The full local check at `55c6db3` passed **772** unit/component cases, lint, types, production build, budgets, QA IDs and fonts.
- Broader local smoke: **102** Home/About and existing core cases (17 each at 320 and 1280 across Chromium, Firefox and WebKit) passed on the runtime through the public-theme/reset changes. Recovery-retry checks were run separately on their later patch. The CSV and storage-specific test counts above are separate suites, not totals to add to the smoke number.

Persistent Focus and Restore/Undo remain disabled while actual write and older-profile transition gates are unresolved. No GitHub Actions inspection, main changes, deployment, or competition submission.

## Earlier browser quality gate

The [Goal field](roadmap-sprint-goal-error-focus.md), [mobile Filters focus](roadmap-sprint-filter-focus.md), [exams unavailable state](roadmap-sprint-exam-readability.md), and [announcement separation](roadmap-sprint-announcement-channels.md) are in this sprint branch. The exact `b17e079` runtime passed **505 of 510** default Chromium browser cases (five expected skips, **zero failures**) and **62/62** targeted retries. The prior full run's eight ambiguous announcement selectors were resolved without weakening the single-announcement-per-change assertion; the separate renderer crash did not recur. See [the exact broader verification](roadmap-sprint-browser-regression.md). The explicitly separate simultaneous-write diagnostic still blocks real shared Focus or Restore activation.

## Continuation: safe integration checks

- [Real App navigation with a test-only Focus surface](roadmap-sprint-focus-shell.md) passed 12 opt-in browser checks and ten existing Chromium shell/dirty-guard cases. Normal startup and public menus still omit Focus. The broader Chromium suite on the `a18a096` App runtime again passed **505**, with five expected skips and zero failures. Its production bundle contains neither the temporary timer module nor the fixture.
- The [sealed snapshot proof](roadmap-sprint-sealed-profile-copy.md) passed 15 browser tests. The proposed profile transition uses an exact chosen snapshot; it cannot promise a current live read of old localStorage. No migration is enabled and real existing records were not used.
- [v1.5 period comparison](roadmap-sprint-period-comparison-math.md) now has standalone math and tests, not a Dashboard card. The combined local check passed **787** unit/component cases, lint, type checking, build and asset/QA/font budgets. The app's compiled JavaScript is byte-identical to the runtime tested at `a18a096` (`7b570977dc7e311775a7d0deae1161076de9fee65ef5c40330c8b92110316bbd`).

- The [standalone v1.5 study time card](roadmap-sprint-period-comparison-card.md) adds exact date ranges, plain-language totals, and distinct empty/unreadable states. It is fixture-only: Dashboard and the normal app bundle do not include it.

- [The v1.6 manual revision shortcut](roadmap-sprint-revision-shortcut.md) is implemented on the sprint branch, without an automatic write or a change to the due ranking. The full branch-level replay is separate from the verified focused journeys.
- [The v1.7 Compact spacing fixture](../../tests/fixtures/density-preview/README.md) uses actual components but remains development-only. The savings at 320 and 1280 px do not justify a persisted setting. System theme, keyboard order, target size, and generated app output were unchanged in the isolated comparison.
- [The v1.8 read-only recap proof](roadmap-sprint-study-return.md) reports a return after a gap in confirmed log dates, never days missed. It is pure math and is not enabled in Dashboard.
- [Exam validation now attaches the error before moving focus](roadmap-sprint-exam-validation-focus.md). The fix is branch-only and passed six exact browser/viewport checks and 24 nearby regressions; it does not alter storage or validation rules.
- The normal Chromium run on the pre-exam revision build (`cd91427`, JS `index-CEmvkcud.js`) completed with **513 passed, five expected skips**. This does not include the subsequent exam focus fix; the full replay against the post-exam asset is a separate run.
- [Offline and local-record assurance](roadmap-sprint-offline-assurance.md) passed 12 checks on each of two compiled builds, including the exact post-exam runtime `88c3d99`. Already-open reads and CSV work offline in the tested flow. Offline first visits did not render, and warm reopen depended on the browser cache. No app code, PWA or sync was added.
- The [test-only interrupted-copy retry](roadmap-sprint-sealed-profile-copy.md#explicit-retry-after-abort) proved that a fresh explicit confirmation can commit once after an abort. All 15 fixture cases passed across three browsers. Migration and other shared writes remain disabled.
- Full local Chromium on the post-exam app (`88c3d99` runtime, JS `index-Duk75HNL.js` SHA-256 `9c2ff19efc561166146523c59ee8d5c48a9814b7f3d30f525b9dcd82ccbb5376`): **515 passed, five expected skips, zero failures**, 520 discovered, 3.9 minutes, two workers. The 809-case local check, opt-in storage/period/offline checks, and targeted non-Chromium runs are separate, not additive claims of full coverage. Remaining changes in this checkpoint are test/docs only. No hosted testing, release or submission.
- [Opt-in History performance baseline](../verification/history-performance.md): two 4× artificially throttled Chromium runs measured 110–116 ms median for 61 rows and 2,004–2,045 ms for 1,499 rows, with all row, Search focus, Dashboard total and exact saved-byte assertions passing. No runtime change, real phone or INP claim. Diagnose render before choosing an optimization; keep all rows, keyboard semantics and export behavior.
- [The session sheet reflows at enlarged text](roadmap-sprint-session-sheet-reflow.md). The scoped header-wrap fix passed 24 exact three-engine checks, 36 nearby regressions and 809 local tests. No other dialogs or stored data changed.
- [The Exam header now keeps Cancel inside its own focus bounds at enlarged text](roadmap-sprint-exam-header-reflow.md). Goal and History Filters needed no change. The narrow extension passed 24 new three-engine cases and 12 adjacent exam cases; profile and validation behavior is unchanged.

## Full Chromium verification after narrow text-size fixes

- Session header app and exact final tests (commit `bb84a0a`): **523 passed, five expected skips, zero failures**, 528 discovered in 4.0 minutes.
- Both Session and Exam headers (commit `77c5e7d`): **531 passed, five expected skips, zero failures**, 536 discovered in 3.9 minutes, local Chromium default desktop/mobile projects and two workers. Compiled JS SHA-256 `9c2ff19efc561166146523c59ee8d5c48a9814b7f3d30f525b9dcd82ccbb5376` and CSS `c5c411008ca69b73728c89bfc3f6b8bc5d615aa9f1858ad95db1f643dce215fc`. Combined local check passed 809 tests plus lint, types, build and budgets. Three-engine targeted checks cover the fixes; this full replay was Chromium only, not physical-device, spoken-screen-reader, hosted or submission verification.
- [Synthetic JSON backup download](roadmap-sprint-json-backup-proof.md) passed exact bytes and read-back plus refusal checks on three engines. The current integrated check repeated eight passes; the normal app build is unchanged. This is not a real backup for restore, and the fixture does not expose a new app action.

## Judge walkthrough on the sprint build

The [five-minute guide](../submission/README.md) was exercised from a fresh profile in both 1280×720 desktop and 320×640 phone-width **Chromium 158** contexts. Node 24.18.0 served the exact compiled app identified above. The fixed fictional IST date was 19 December 2026. Both routes passed the same end-to-end journey: blank required fields saved nothing; sample data gave 180 minutes (30%), seven hours remaining, and Science due with 1/5; manually saving 30 minutes gave 210 minutes (35%) and removed the reminder without overwriting the historical rating. Reload and search found both Science records. Editing only the new record to 45 minutes gave 225 minutes (37%) and 6 h 15 min remaining. Deleting only the new record left the exact three original rows and returned Dashboard to 180 minutes (30%) and Science due. Adding tomorrow’s fictional exam showed “1 day left” without changing study totals. These are local guides/tests, not hosted, physical-phone or submission verification. The separate [screenshot pair](../assets/screenshots/sprint-science/README.md) uses the same fictitious flow on 16 December, so its dates differ by design.

## Contributor-pinned toolchain replay

The [contributor guide](../../CONTRIBUTING.md) pins Node 24.18.0. The Linux x64 binary was extracted from the official release in scratch, archive SHA-256 `55aa7153f9d88f28d765fcdad5ae6945b5c0f98a36881703817e4c450fa76742`, and identified as **Node 24.18.0 with npm 11.16.0**. The prepared dependency tree passed `npm run check` (809/809) and Chromium default desktop/mobile with one worker (531 passed, five expected skips, zero failures; 6.9 minutes). Both commands exited 0.

A second clean dependency directory ran `npm ci --offline --no-audit --no-fund` against a copy of the populated package cache (242 packages), then `npm run check` (809/809). Both exited 0. No package or lock modifications, no network install during this rehearsal, and no browser rerun in the fresh install. Every emitted `dist/` file matched the first pinned run and the earlier Node 24.24.0 builds. Package SHA-256 `9ba355b76310a8b488286edd75f8d52bdcd90e50a291235ae96465be29a1feeb`; lockfile `9b5904458eab0353d19ed8cf730245b7132c6c3fc5542daac41ca9c2c9703582`. The application identity remains the `77c5e7d` runtime plus subsequent test/docs changes that do not change the build. Normal output matches the screenshot and judge walkthrough build. This is local contribution evidence, not GitHub Actions, physical devices, production or submission.

- [Partial recovery labels](roadmap-sprint-partial-recovery-copy.md) identify retained-only Dashboard and History results, with calculations, controls and storage unchanged. The focused 44-case browser matrix passed across three engines; the full pinned replay is tracked separately.

## Recovery wording and confidence-scale accessibility

- After partial recovery wording (`9dbb40a`), the full default Chromium suite on contributor-pinned Node 24.18.0 passed **539**, with five expected skips and zero failures. The 44 neighboring three-engine cases include the CSV and revision guards; no new storage behavior was added.
- The Add/Edit Confidence group now describes 1 as low confidence and 5 as high confidence without changing its appearance. When validation fails, the existing associated error is read alongside the scale description; correcting the input removes only the error. The focused browser lifecycle test passed at 320/1280 px in Chromium, Firefox and WebKit: invalid submission changes no bytes, arrows select ratings, manual Add/Edit persists exactly the selected rating and keeps focus/status behavior. Browser accessibility descriptions, not spoken screen-reader output, were verified.
- The exact confidence candidate passed **809** local tests, lint, types, build and budgets on contributor-pinned Node 24.18.0 and **541 of 546** default Chromium cases with five expected skips and zero failures (3.9 minutes, two workers). Compiled JS SHA-256 `06ed2cf37eb5327f45d58324d3d3858068e0ab3c2a9afab5e1dc429d92f66cb5`, CSS `c5c411008ca69b73728c89bfc3f6b8bc5d615aa9f1858ad95db1f643dce215fc` unchanged. Not a hosted, Actions, physical-device or submission check.

## Optional goal-save recording cue

Two fresh fictional desktop Chromium contexts (1280×720, Node 24.18.0) ran the complete Science walkthrough and then saved a 12 h goal at the end. Both the local `24e5a4f` baseline (JS SHA-256 `17ee4a31e6c26fc968a37d7818caeb2dd4b6d8f441771748c3c782b467918616`) and the local `77c5e7d` sprint app (`9c2ff19e…`) showed the same 3 h of 12 h, **25%**, **9 h remaining**. The goal persisted as 720 minutes after reload while the three original fictional session records and the Science due/1-of-5 state stayed exact. This verifies an extra live-app action in a local rehearsal, not a timed edit, physical-phone run, hosted release or submission.

- [Isolated clean Focus restart](roadmap-sprint-focus-full-restart.md): a pre-deadline fictional countdown recovered the same run at 7:00 active and 18:00 left when Chromium fully closed and relaunched with the same disposable profile. Explicit Pause saved 7:10; no completed or study records were added. Two integrated repetitions passed, normal app output unchanged. Do not infer durable completed-review support, crash recovery or release readiness.

- [Pending Focus review fixture](roadmap-sprint-focus-pending-review.md): an isolated completed countdown became one durable review after an explicit fixture transaction, retained it across clean restart, and did not add to study History. An aborted request left the active run intact until explicit retry. Six integrated opt-in Chromium cases passed, with the normal build unchanged. This is not a production pending-review schema, timer activation, or History-write approval.

- [Portable backup review contract](roadmap-sprint-portable-backup-contract.md) records the required fields, exclusions, complete-source evidence, and remaining design/release gates. Docs only; no production wire format, additional tests, writer or UI is implied.

- [Pure portable inspection evidence](roadmap-sprint-portable-backup-contract.md#schema-neutral-inspection-fixture): 25 fixture cases, 834 full local tests, byte-identical normal app. An inspection match grants no write or export authority.

## Full local cross-browser replay

Local candidate: `b05ee0c912c87359884bac071ad369eec92eef30`, Node 24.18.0 and npm 11.16.0. The complete `npm run check` succeeded (834 tests across 55 files). Then the separate `playwright.qa.config.ts` regression matrix finished in 8.0 minutes: **300 passed, zero failed or skipped**, with 50 cases each at 320 and 1280 px in Chromium (reduced motion), Firefox and WebKit. This is separate from the earlier default Chromium suite (541 passed, five expected skips on the same normal runtime); counts are not additive coverage because suites overlap.

The matrix covers selected core, public, exam and navigation workflows; it is not the entire default suite on every engine or a physical-phone or screen-reader check. The application output is unchanged by the backup inspection fixture. Focus and backup remain disabled, and hosted release and submission are not verified.

## Keyboard focus from Dashboard to Study tools

Pressing Enter on the Dashboard’s Manage exams link used to remove the focused element and leave focus on the document body. The regression failed at the destination-heading focus check in all six browser/width combinations on the baseline. The fix moves focus to the existing Study tools heading only on a Dashboard-to-Study-tools transition when focus would otherwise be lost and the app is not modal-locked. The next Tab reaches Add exam. Desktop primary navigation and mobile drawer focus follow their existing paths. A fictional-profile test checks that the exact study storage is unchanged.

Contributor-pinned Node 24.18.0/npm 11.16.0: `npm run check` passed (834 tests in 55 files), and 48 focused browser cases passed across 320/1280 px in Chromium, Firefox and WebKit, including two new checks per combination. The wider 300-case run above preceded this runtime change. These are browser focus checks, not spoken screen-reader or physical-device results.

### Full browser rerun after the focus fix

On runtime commit `fb1978b3ddd5730e0662fbeaf9f68bc000daad4f` with contributor-pinned Node 24.18.0, the complete local default Chromium run exited 0: **545 passed, 5 expected skips** (3.8 minutes). The separate Chromium/Firefox/WebKit regression run exited 0: **312 passed, no skips** (8.2 minutes). The two suites overlap. Local results only: no GitHub Actions, physical-device, hosted or submission verification. No experimental feature was enabled.

## Public-entry reflow at enlarged text

Affan resumed the private sprint at 2:36 p.m. IST. The follow-up local audit reproduced public pages overflowing to 378 px on a 320 px viewport in the doubled-text simulation, across all six browser projects. The goal editor already fit at the tested widths and was not changed. Home's sample and Science story now wrap at their available measure, the seven weekday labels remain present, and the shared footer's decorative logo no longer forces extra width. This changes CSS only in the application.

Contributor-pinned Node 24.18.0/npm 11.16.0: 834 local tests passed and the complete public-page spec passed **60/60** across Chromium, Firefox and WebKit. The new check verifies no overflow in main/footer, usable keyboard navigation from Home and About to Dashboard, and no writes in a fresh fictional profile. An independent six-case replay passed. All 12 default-size, light-theme Home/About visual and geometry comparisons across 320 and 1280 px matched the prior build. Compiled JS bytes were unchanged. This verifies simulated text enlargement, not native zoom, physical phones, spoken assistive technology or hosted behavior; the full-app browser counts above belong to the preceding runtime.

### Full browser rerun after public reflow

On exact runtime `1a71d5ae78a4c25f11ca86ddd349fc9141c69592`, the complete local default Chromium run passed **547** with five expected skips (3.9 minutes). The separate Chromium/Firefox/WebKit run passed all **318** with no skips (8.5 minutes). Both exited 0 using contributor-pinned Node 24.18.0. Suites overlap; this is not hosted, Actions, native-zoom or physical-device verification.

- [Weekly comparison read-source proof](roadmap-sprint-period-comparison-card.md#read-source-eligibility-is-fixture-only): repaired and missing primaries cannot masquerade as complete history in the model. 29 targeted and 863 full local cases passed; application output unchanged and no Dashboard integration.

### Dark theme and short-viewport reflow follow-up

The unchanged `1a71d5a` build passed three local runs (Chromium, Firefox, WebKit) at 320 × 355 CSS px in confirmed dark theme and simulated doubled text. The focused Home review and About heading remained in the viewport after keyboard navigation; both sets of seven weekday labels were visible. Main and footer had no horizontal overflow, Axe reported no violations on Home/About in those states, and keyboard entry to Dashboard wrote nothing in a disposable profile. No new defect or runtime change. This was a scratch replay on Node 24.18.0, not a native text-zoom or manual screen-reader/physical-device test.

- [Mounted saved-sessions comparison](roadmap-sprint-period-comparison-card.md#mounted-saved-sessions-comparison): see the exact local app and recovery checks. No schema, save, or release changes.

- The mounted comparison runtime passed **868** local tests, **559** default Chromium cases (five expected skips), **354** overlapping cross-browser cases, and **12** separate standalone-card cases. See the [exact verification record](roadmap-sprint-period-comparison-card.md#full-local-regression).
