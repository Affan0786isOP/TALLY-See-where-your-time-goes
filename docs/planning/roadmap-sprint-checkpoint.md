# Tally sprint checkpoint · 19 December 2026

The branch is a private review candidate, not a release. This checkpoint separates current app features from experimental proofs; exact commits and their verification scope are pinned in the review.

Affan paused at 2:28 p.m. IST and resumed work at 2:36 p.m. IST on 19 December. The same private branch and local-only limits apply.

**834** local tests passed. The earlier keyboard-fix runtime passed **545** default Chromium checks (five expected skips) and **312** checks in the separate Chromium, Firefox and WebKit suite. These local suites overlap; neither verifies hosted or physical-device behavior. The mounted comparison runtime passed **868** local tests, **559** default Chromium cases (five expected skips), **354** overlapping cross-browser cases, and **12** separate standalone-card cases. See the [exact verification record](roadmap-sprint-period-comparison-card.md#full-local-regression). [Runtime and exact results](roadmap-sprint-review.md#full-browser-rerun-after-the-focus-fix).

## 7:52 p.m. IST continuation

See the [parallel-work ledger](roadmap-sprint-evening-wave.md) for exact commits, tests, and safeguards. The daily activity view, rescue downloads and responsive accessibility work are branch app changes. Durable Focus and the new study writer remain test-only; they are not evidence that the existing app can safely restore, undo or migrate data.

## Enabled in the branch app

- Dashboard compares saved sessions in two adjacent seven-day windows. It shows no numbers when the local view cannot be verified; a relevant peer change requires a fresh load. [Scope and evidence](roadmap-sprint-period-comparison-card.md#mounted-saved-sessions-comparison).

- Dashboard exports all confirmed sessions; History exports exactly the visible matched rows. Known unsafe/partial/stale data refuses the download. CSV is local and does not modify records or backups. [Partial recovery labels](roadmap-sprint-partial-recovery-copy.md) make clear when summaries are based only on recovered sessions. See [CSV verification](roadmap-sprint-csv-stale-guard.md) and the [spreadsheet import guide](../csv-import.md).
- Observed peer changes prevent known stale edits, resets and backup retries; a study form keeps its draft. These checks do not coordinate simultaneous writers or old code. Goal validation, phone filter keyboard focus, unreadable-storage copy and status announcements received targeted improvements.
- [Manual revision shortcut](roadmap-sprint-revision-shortcut.md) prefills only the highest-priority subject and uses manual Save. [Exam validation focus](roadmap-sprint-exam-validation-focus.md) attaches the error before moving focus. The [Session](roadmap-sprint-session-sheet-reflow.md) and [Exam](roadmap-sprint-exam-header-reflow.md) headers wrap when large text needs space.

- On **Manage exams**, keyboard focus lands on the Study tools heading and the next Tab reaches **Add exam**. Existing primary navigation focus stays intact.

- Home and About fit a 320 px viewport in the 200%-text simulation, with links and keyboard destinations preserved. [Public-entry reflow evidence](roadmap-sprint-review.md#public-entry-reflow-at-enlarged-text).

## Isolated, not enabled in the normal app

- Focus clock, isolated IndexedDB, frozen review, test-only consent and App navigation. The [clean browser restart test](roadmap-sprint-focus-full-restart.md) verifies a pre-deadline countdown in a disposable Chromium profile. The [pending review fixture](roadmap-sprint-focus-pending-review.md) verifies one completed fictional review without a History write. No default Focus route or timer-to-History write.
- Versioned study-profile receipts, sealed synthetic snapshots and test-only guarded Add. No actual migration or live-copy promise.
- v1.4 file envelope, validation, backup preview and Undo/reminder eligibility. No normal app backup, Restore, Undo or automatic reminders.
- [v1.7 Compact experiment](../../tests/fixtures/density-preview/README.md), and [v1.8 study-return recap](roadmap-sprint-study-return.md). The private recap still needs a confirmed read source and a placement decision. The Compact savings do not justify storing a preference now.

## Gate before normal shared writes

The [portable backup review contract](roadmap-sprint-portable-backup-contract.md) separates what a complete backup includes from what confirms that its source is settled. It is a proposal, not a mounted backup or an approved production schema.

A real profile transition needs review and verified guarded receipts across add/edit/delete/goal/theme/exam/repair/reset, including capacity, failures, crash/reload, older-tab isolation, rollback and user-visible recovery. The synthetic race suites deliberately remain separate from normal green tests. Observed failures are evidence that the gate remains open, not a measure of everyday loss. Do not activate migration, durable Focus logging, Restore or Undo to make a milestone look complete.

## Verification commands for a future authorized review

```sh
npm ci
npm run check
npx playwright install chromium firefox webkit
npx playwright test --workers 2
```

Default and opt-in suites use disposable fictional data and independent local preview ports. Keep exact code/asset snapshots, known skips and failures in the [review](roadmap-sprint-review.md); do not combine dissimilar runs. Automated checks miss some physical phone, spoken screen-reader and spreadsheet import behavior. No GitHub Actions inspection, hosting changes, production promotion, public release or IAIB submission are in this sprint.

[Plan](roadmap-sprint-2026-12-19.md) · [Prioritized backlog](roadmap-sprint-improvements.md) · [Master roadmap](ROADMAP.md)
