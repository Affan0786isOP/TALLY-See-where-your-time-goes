# 7B — Independent QA plan

> For v1.1.2, run the [shell tests](../../../tests/e2e/shell.spec.ts) at both configured widths. Check a scroll reversal during the 850 ms transition at 320, 1280 and 1500 pixels wide. Verify that the bar returns to its starting width and that the theme icon stays still after the reveal. See [verification commands](../../../README.md#verify).

Claude approved the revisions on 16 Dec 2026. Internal plan, no test results. The [brief mapping](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/blob/bff7ff43a689f7153cad7db89dc7154fdc40cc7d/docs/planning/phase-01/1.3-scoring-strategy.md) requires six working features on laptop and phone. Test tools, widths and gates are project decisions.

## 7.1B — Lowest sufficient layer

[1.5](../phase-01/1.5-acceptance-tests.md) supplies each Given, When and Then. Join prefix and suffix with a hyphen in the first table. Its 229 primary assignments include conditional cases. U = Vitest pure units (87), C = Vitest integration with injected adapters or Testing Library and jsdom (97), E = Playwright browser (45). Use @axe-core/playwright. All are dev-only. Run shared logic once per build. Browser journeys reuse representative inputs without duplicating the full suite. The [data protection table](#data-protection) uses full IDs and includes manual checks.

| Prefix | U | C | E |
|---|---|---|---|
| F1 | 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 17, 18, 19, 20, 21, 22 | 02A, 02B, 02C, 02D, 15, 16, 25 | 01, 23, 24 |
| SEC | — | — | 01, 02, 03, 04, 05 |
| F2 | 01, 02 | 06 | 03, 04, 05, 07 |
| ST | — | 01, 02, 03, 04, 05, 06, 07, 08, 09, 11, 12, 13, 14, 15 | 10 |
| F3 | 04, 05, 06, 07, 16 | 01, 02, 03, 08, 09, 10, 13, 14, 15 | 11, 12 |
| F4 | 01, 02, 03, 04, 07, 09, 10, 11 | 05, 06, 08, 12, 13, 14 | — |
| F5 | 01, 02, 06, 07, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25, 26, 27, 28, 29, 31, 32 | 03, 04, 05, 08, 09, 10, 11, 21, 22, 23, 24, 30, 33 | — |
| DT | 02, 03, 04, 06 | — | 01, 05 |
| F6 | 01, 03, 09, 12, 15, 16, 18 | 02, 04, 05, 06, 07, 08, 10, 11, 13, 14, 17, 19, 20, 21, 22 | — |
| UX | — | 02, 03, 05, 06, 08, 09, 13, 15, 16, 17, 18a, 18b, 18c, 19 | 01, 04, 07, 10, 14, 14a |
| MOB | — | — | F1, F2, F3, F4, F5, F6, 07, 08, 09 |
| V | 01, 04, 06 | 02, 03, 05 | — |
| B1 | 01, 02, 03, 07, 08, 09, 10, 11, 12, 16 | 04, 05, 13, 14, 15 | 06 |
| B2 | 01, 10, 11 | 06, 07, 08, 09, 12, 13 | 02, 03, 04, 05 |
| B3 | 01, 02, 03, 04, 05, 09, 10 | 06, 07, 08 | — |
| NAV | — | — | 01, 02, 03, 04, 05, 06, 07 |
| ERR | — | 01 | 02 |

Reconcile this table with 1.5 in CI. Reject missing, duplicate or unknown IDs. B1–B3 run only for shipped bonuses. UX-14, NAV-03 and NAV-07 require applicable tools. B1-13/15 depend on supported subject operations. NAV-04/05 check absent controls in applicable builds. MOB rows target 320. Conditional exclusions need a reason, never a pass. ERR-01 injects a throwing child inside an isolated boundary, checks Reload and exact unchanged storage with zero writes. Keep synthetic failure outside clean smoke.

### Data protection

The 43 cases below supplement the 229 assignments above. Match each ID to the [acceptance criteria](../phase-01/1.5-acceptance-tests.md#data-protection), the [v1.4 verification plan](../v1.4.0-data-protection.md#4-verification-and-t3-handoff) and the [test paths and outstanding checks](../ROADMAP-DP-CASES.md). Record the build, browser or application version, storage path and evidence for each run. Keep untested boundaries open. A single IndexedDB commit cannot exercise an interruption between separate primary and Focus writes.

| Case | Method | Verification |
| --- | --- | --- |
| DP-01 | Browser | Restore the exported file in a fresh browser context. Compare every portable field with the source and independently total Dashboard minutes. |
| DP-02 | Browser | Capture records and recovery state, preview on a populated device, then cancel by button and Escape in separate runs. Compare both snapshots. |
| DP-03 | Browser | Choose truncated JSON, invalid records and unsupported formats. Record each explanation and compare all stores before and after refusal. |
| DP-04 | Browser | Preview in tab A, save a session in B, then confirm in A. Check the stale warning and the exact edited records after reload. |
| DP-05 | Browser | Fill browser storage and attempt replacement. Compare all records after reopening. Record injected quota errors separately from actual exhaustion. |
| DP-06 | Browser and manual | Download CSV containing quotes, commas, Unicode and formula prefixes. Parse column boundaries and use the spreadsheet checks in DP-16. |
| DP-07 | Browser | Restore a different valid profile, immediately undo and reload. Compare all prior records and recompute the Dashboard totals. |
| DP-08 | Browser | Export a paused timer with a waiting review. Check the exclusion warning, restore elsewhere and confirm exactly one review with zero earlier credit. |
| DP-09 | Browser and manual | Filter 48 sessions to 12 and compare each downloaded row with History. Check the header separately, zero-match disablement, all 48 after clearing and the backup link. |
| DP-10 | Browser | After preview edit in another tab. Trace writes from the confirming tab under coordination and require zero changes in every store. |
| DP-11 | Browser | Use 4,400 sessions. Fail the Undo and primary writes separately, then interrupt after staging with a prior Undo. Reload, compare its ID and deadline, and exercise Undo. Record single-transaction aborts separately. |
| DP-12 | Browser | Interrupt after the primary commit before Focus. Reopen twice and compare records, review IDs and credit counts. Document which commit boundaries the build exposes. |
| DP-13 | Browser | Reload before Undo, then repeat after an edit and at seven days. Check prior totals on success, refusal explanations and deletion on expiry or invalidation. |
| DP-14 | Browser | Clear during import, Undo and completed restore. Interrupt each deletion and reopen. Inspect slots, pointers, operation IDs, invalidation and reset markers after cleanup. |
| DP-15 | Browser | Use the real file picker for files over 5 MB, future versions, old schemas and unrelated JSON. Check each migration or refusal and unchanged storage on rejection. |
| DP-16 | Manual | Record versions for Excel, Sheets, LibreOffice and Numbers. Check inert formulas, apostrophes, Unicode, quoted newlines, date and numeric coercion and semicolon locales. |
| DP-17 | Browser and manual | Read each rescue source independently with malformed text, newer schemas and lone surrogates. Compare device downloads and suppress files for blank or failed reads. |
| DP-18 | Browser | Keep v1.3 open across a v1.4 restore and retry edits and reset before and after refreshing the older build. Compare Undo, invalidation and applied IDs. Identify same-build controls separately. |
| DP-19 | Browser | Interrupt on both sides of the Focus write. Reload twice in two tabs. Count one review per ID, check pendingImport cleared and exercise Undo. |
| DP-20 | Browser | Control first-use and backup dates. Cross nine and ten sessions with days 29 and 30. Verify one card, snooze through reload, opt-out and JSON-only baseline changes. |
| DP-21 | Browser | Start or pause a timer before preview and again between preview and confirmation. Check refusal, preserved timer and zero restore writes. |
| DP-22 | Browser | Seed local and imported drafts with overlapping IDs and confirmed sessions. Compare preview counts, generation and credits after reload. Undo and check displaced drafts. |
| DP-23 | Browser | Choose “Back up this device first” on a populated profile. Exercise download and Cancel, return to preview and cancel replacement. Compare records. |
| DP-24 | Browser | Upload duplicate IDs and a day over 1,440 minutes. Inspect bounded row diagnostics for private text and verify zero partial imports. Keep equal rows with distinct IDs. |
| DP-25 | Browser | Inspect downloaded JSON with timer, recovery, reminder and Undo state present. Check for leaked operation IDs, pointers or writer guards. Verify pending work blocks unsafe export. |
| DP-26 | Browser | Test manual discard, clock rollback and expiry separately. Inspect the explanation, reload and verify deletion. Inject a failed cleanup and check the warning. |
| DP-27 | Browser | Interrupt committed Undo before and after Focus and cleanup, including across expiry. Trace settings application once and retain the required slot until completion. |
| DP-28 | Browser | Edit from an older tab, change theme or Focus settings, dismiss a review and revert edits in separate runs. Crash before pointer cleanup and verify continued refusal. |
| DP-29 | Browser | Fail each write of the second restore separately. Reopen, check orphan cleanup and the first deadline, then use the original Undo. |
| DP-30 | Browser | Leave import or Undo pending and request a second restore. Require completion or refusal before any snapshot. Exercise guarded rollback after repeated quota failures. |
| DP-31 | Browser | Race reset against another tab resuming work. Fail each slot deletion separately. Reload and verify reset retries before any replay. |
| DP-32 | Browser | Restore over a valid primary with a recovery copy. Reload normally, download and compare the retained bytes, then remove only that copy. |
| DP-33 | Browser | Start without a primary, restore and undo. Interrupt before and after removal. Reopen and verify primary absence and usable retained drafts. |
| DP-34 | Browser | Disable coordination, including on reload with pending operations. Check disabled actions, visible reasons and zero resumed writes. |
| DP-35 | Browser and manual | Inspect downloads on physical devices. Compare local filenames, privacy text, UTF-8 BOM, CRLF, headers, row order, omitted IDs and visible signed or prefixed text. |
| DP-36 | Browser | Record persistence requests across CSV, Cancel, first JSON start, repeat and reload. Deny persistence and check the JSON download still starts. |
| DP-37 | Browser | Pause after staging and after commit while another tab sweeps. Verify lock waiting. Force early release, corrupt a candidate and crash separately. Reject missing or invalid candidates. |
| DP-38 | Browser | Inject post-write errors with old, intended, unexpected and unreadable primary states. Inspect both slots after Restore and Undo. Allow cleanup only for proven orphans. |
| DP-39 | Browser | Crash after invalidation before cleanup, then restore identical values. Attempt Undo and guarded rollback. Check both refuse the ID and internal writes preserve markers. |
| DP-40 | Browser | Exhaust quota during Focus rollback and reload twice. Inspect reverted data, pendingUndo, reviews and slot. Block saves and discard. Test rescue, recovery removal, retry and reset separately, including empty-device finalization. |
| DP-41 | Browser | Change a draft before merge and after marking. Check drift refusal. Roll back unchanged cases on either side of merge, including missing primary, conflicting IDs and partial batches. |
| DP-42 | Browser | Cross expiry during import and committed Undo. Check slot retention, deadline refusal and cleanup. Preview the previous-data download with empty reviews, settings and presets. Reject corrupt slots without side effects. |
| DP-43 | Browser | Run the v1.3 T3 matrix across import, active and committed Undo and interrupted reset. Verify fences after primary deletion, removal at finalization or invalidation and blocking of unsafe v1.2 paths. |

## 7.2B — Integration and clock

- Build independent, fresh fixtures with fixed IDs and creation times. Verify validation before write, commit after success, draft preservation after failure, selectors after changes, and dashboard isolation from filters. Never import production selectors to generate expectations.
- Inject local noon 2026-12-16T12:00:00+05:30. Set unit process TZ and browser timezoneId to Asia/Kolkata. Use fresh contexts for static setFixedTime versus advancing timers. Recheck [Playwright 1.56.1 clock methods](https://github.com/microsoft/playwright/blob/v1.56.1/docs/src/api/class-clock.md) and matching browser binaries at preflight.
- Before navigation install the clock at 23:58, pauseAt 23:59, runFor 120000 ms. On 17 Dec expect 11–17 Dec and the 10 Dec record excluded. Separately fastForward across midnight and resume visibility. Science on 14 Dec becomes due. Check year boundary, leap day and a 23-hour DST day (general robustness) in units. Include one real-clock smoke. Simulated suspension does not establish native OS behaviour.

## 7.3B — Browser journeys

Use production dist, clean contexts and fixture resets between independent paths. Group assertions in journeys. Attach console.error, pageerror, window error and unhandledrejection observers before startup for every page through teardown. Fail on any occurrence or missing required asset. No blanket exclusions.

| Tier | Journey and representative assertions |
|---|---|
| P0 | Fresh UX-01 functional half, default shortfall, load S, verify chart, Science and both alerts, edit goal to 5 h, confirm 60%, reset. |
| P0 | One-tap add, valid save, newest-first History and NAV-06 reload. Edit, cancel deletion then confirm. Filter H by Maths, 10–16 and Algebra, get one row, clear to four with unchanged dashboard. |
| P0 | Backdate Science three days, add recent session, delete recent session. Warning appears, clears, returns. Assert updated totals and shortfall. |
| P1 | One invalid example per date, subject, minutes and confidence field, daily edit cap, maximum labels, dirty cancel and failed storage write. |
| P1 | Goal invalid, exact and over target, all-time weakness, tie representative, inverted date range, recovery reload, safe literal rendering, midnight and persistent-profile restart. |

Include all applicable E assignments in these tiers. Non-P0 core E checks belong to P1. Cover MOB-F1–F6 on phone as part of these flows. Run one end-to-end journey per shipped bonus plus its E assignments before release, including tools reload. ERR-02 spans the normal suite.

## 7.4B — Execution matrix

| Gate | Platform | Coverage |
|---|---|---|
| 10 | Chromium Light, 320×640 and 1280×720 | P0 + P1, axe on representative states |
| 10 | Chromium Dark, both | P0 + axe, including contrast and UX-14a |
| 12 | Chromium reduced motion, both | P0, verify immediate theme change |
| 12 | Firefox and WebKit, both | P0 only |
| 12 | Physical phone | One manual P0, record model, OS, browser, touch and keyboard issues |

For each F1–F6 × width cell link the relevant P0/P1 steps, lower-layer ID results and shared dependencies (dates, storage, alerts, navigation as applicable). Require both browser widths independently. Capture at least one representative screenshot per cell. Save report, JUnit, CI job and failure traces for 30 days through judging. Record SHA, build, time IST, ID, layer, fixture, browser, width, theme, motion, expected, actual, status, artifact and defect. Use PASS, FAIL, BLOCKED, NOT_RUN or justified NOT_APPLICABLE. Only PASS counts. Track UX-01 functional and anonymous assertions separately until both pass.

## 7.5B — Accuracy oracles

For studied minutes S ≥ 0 and goal G > 0, displayed percent = floor(100 × S / G) ≥ 0 with no upper cap. Bar = min(100, 100 × S / G) in [0,100] using the unrounded ratio. Reached iff S ≥ G. Remaining = max(0, G − S).

| Studied / 600 | Text | Bar | Minutes left | State |
|---|---|---|---|---|
| 0 | 0% | 0% | 600 | Short |
| 45 | 7% | 7.5% | 555 | Short |
| 135 | 22% | 22.5% | 465 | Short |
| 180 | 30% | 30% | 420 | Short |
| 200 | 33% | 33⅓% | 400 | Short |
| 450 | 75% | 75% | 150 | Short |
| 599 | 99% | 99⅚% | 1 | Short |
| 600 | 100% | 100% | 0 | Reached |
| 601 | 100% | 100% | 0 | Reached |
| 720 | 120% | 100% | 0 | Reached |

Use EMPTY, DEFAULT, S and H from 1.5. H has four rows, 90 Maths + 45 Science in-window, 20 excluded. S has 60 each, Science 1/5 inactive three days. Test 7.5 and 7.25 hours as 450 and 435 minutes, reject 7.51. Accept 1000 + 440, reject 1000 + 441. Use seeded permutations to check chart sums, invariance under ordering and filters, reversible edits and unchanged state after invalid writes. Independently test minimum across all history, lower unrounded average, latest minimum date then alphabetical order.

## 7.6B — Storage

Use one recovery function, one primary key and one backup. No separate modules or extra keys for ST-12–15. Simulate faults with an injected adapter, plus a representative browser primary write fault installed before navigation and scoped to the app key. Compare raw snapshots and write attempts. Native quota and permission behaviour need separate observation. Never infer it from simulated exceptions.

| IDs | Fault and check |
|---|---|
| ST-01–03 | Missing, malformed and mixed records. Verify defaults, exact raw backup, valid Maths 45 retained from mixed data and recovery notices. |
| ST-04 | Throw SecurityError on storage access or read. No false load or samples. |
| ST-05–06 | Throw QuotaExceededError on primary write after seeding Maths 45. Try add, edit and delete independently. Original intact, add draft retained. |
| ST-07–08 | Recover malformed or mixed input, add Science 30, expect 30 or 75 and unchanged backup. |
| ST-09–10 | Reject backup write and block replacement. Separately reload successful mixed recovery and verify one original backup. |
| ST-11 | Confirm reset with unrelated sentinel key. Only app data removed. |
| ST-12–13 | Return mismatched backup bytes or seed newer schema. Preserve primary, warn and block unsafe writes. |
| ST-14 | Throw on backup removal after primary reset. Report incomplete reset and retain backup. |
| ST-15 | Seed existing backup plus damaged primary. Never overwrite backup automatically. Warn and keep damaged portion read-only without rewriting its envelope. |
| UX-16–17 | Reject sample write or primary reset operation. No partial insertion, lost record or false success. |

F2-05 uses a temporary persistent profile, saves 90 min and goal 8 h, closes browser fully, relaunches same origin/profile and verifies records and goal. Dispose of the test profile. Private context closure is not a persistence test.

## 7.7B — Accessibility, performance and reviews

- Axe scans populated, empty, validation and dialog states during P0 in both themes. Require zero violations. Review incomplete checks manually. Test keyboard-only operation, logical focus and restoration, 200% browser zoom, screen-reader labels, chart equivalents, live alerts and errors with NVDA or TalkBack. Manual checks cover meaning and usability that DOM audits cannot establish.
- Check 14 px text, 44 px targets, contrast, success icon plus text and reduced motion against 3.6. Confirm actual WOFF2 coverage, OFL, local requests, fallback shift and tnum plus equal rendered digit advances per weight. Escalate missing or uncertain support to Affan before changes.
- From Stage 2 clean-build CI sums gzip sizes of initial JS, CSS and fonts separately (100/20/100 KiB maximum). At Gate 12 record browser, Lighthouse and runtime versions, serve production build, reseed S in each clean profile, preserve fixture during audit and clear network cache. Verify fixture survived. Save HTML and JSON for three cold runs each mobile and desktop. Require per-profile medians ≥95 independently for Performance, Accessibility and Best Practices. No pooling.
- Gate 12: route via AutoForge to QualityForge. Explicitly invoke bug-hunt for cross-feature regressions, over-engineering-review for the single recovery function and security-audit for client rendering, storage and privacy. Record specialist revision, SHA, scope, evidence, findings, severity, corrective diff and retest or supported clean outcome. No audit credit for an invocation alone.

## 7.8B — Gates and evidence

Trace the six features (36) to the 12 cells, correctness (12) to oracles, usefulness (12) to journeys, design (12) to device and accessibility evidence, code (10) to CI and public repo, video (13) to timed signed-out review, extras (5) to shipped tests. See [scope](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/blob/bff7ff43a689f7153cad7db89dc7154fdc40cc7d/docs/planning/phase-01/1.6-final-scope.md).

S0 = loss, exposure or unavailable app. S1 = wrong required result or blocked journey. S2 = localized issue with usable workaround. S3 = cosmetic. Log ID, SHA, environment, evidence, expected/actual, reproduction, severity, owner, fix and retest. Any failed required assertion blocks its gate regardless of severity. Neither gate credits blocked, skipped or unrun work.

### Gate 10

Plan tests alongside features. Five hours for mandatory verification and fixes: 45 min lower-layer triage, 60 min Light journeys, 30 min Dark and axe, 120 min fixes and regression, 45 min evidence and reruns. If over budget reduce bonuses, never checks.

- [ ] All applicable core units and component checks pass, including all calculations and validation.
- [ ] Chromium Light P0/P1 and Dark P0 pass at both widths. Required axe scans have zero violations.
- [ ] No console or page errors, unhandled errors or open S0/S1. CI lint, types, build and bundle budgets green.
- [ ] All 12 feature cells green with evidence on the candidate SHA. Protected preview permitted for functional UX-01 only. Keep anonymous result separate.
- [ ] Record passage time IST. Only then prioritize B3 and B1 independently. B1 may proceed if B3 is blocked. B2 requires passage by 18 Dec 14:00 IST and both earlier bonuses tested. Freeze 18 Dec 23:00 IST.

### Gate 12

- [ ] Rerun core checks against release candidate. All shipped bonus checks pass. Fix regressions or remove the bonus and rerun.
- [ ] Reduced-motion and secondary-engine P0, physical phone P0, keyboard, zoom, screen reader and font checks recorded.
- [ ] Six Lighthouse reports meet medians. All three specialist reviews evidenced. No unresolved blockers.
- [ ] Verify main's history shows the stage commits by checking the recorded SHAs and commit graph. No squashed release PRs.
- [ ] Check Stage 2 v0.1.0 anonymous production evidence for access, hash refresh and assets. Before release verify UX-01 on stable production domain in clean signed-out contexts at both widths. No preview credentials. Record URL and SHA. Gate remains open until verified.
- [ ] Review statuses and artifacts against final build. Record release sign-off separately from submission receipt.

See [7A](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/blob/bff7ff43a689f7153cad7db89dc7154fdc40cc7d/docs/planning/phase-07/7A-verification.md) for the additional case bindings and mobile measurements.
