# Tally sprint checkpoint · 19 December 2026

## What works on this branch

Dashboard exports all confirmed sessions; History exports the rows it displays. Both refuse unsafe data and detected cross-tab changes. CSV uses a local download and does not change storage or backup status. See the [CSV implementation checks](roadmap-sprint-csv-stale-guard.md) and [spreadsheet guide](../csv-import.md).

```sh
npm ci
npm run check
npx playwright install chromium firefox webkit
npx playwright test --config playwright.csv.config.ts
```

The CSV config lists the same 72 cases that passed across three engines and two widths, independent of normal QA. Give the preview a free `PW_PORT`. The baseline write race has a separate opt-in config and is expected to be reproducible until fixed; do not equate the green CSV suite with repaired writes.

## What is isolated

- Focus clock, controlled view, temporary controller, guarded store/peek and frozen review reconciliation. Focus IndexedDB probe passed 63 cases; there is no routed persistent Focus or study-history write from Focus.
- Backup summary, UTF-8/JSON envelope and confirmed-session validation. No backup exporter, real restore or Undo is enabled by these pieces.
- Study write receipt proof, opt-in race tests and optional async SessionForm support. The real legacy build bypasses the receipt on Add and Clear all; a fresh observer can detect it, not prevent it. Keep any future app-level guarded add test opt-in and clearly mark synthetic results.
- Read-only v1.5 comparison is a proposal after data safety, not implementation. No cloud, sync, release, publication or submission.

## Where to continue

[Plan](roadmap-sprint-2026-12-19.md) · [Decisions and evidence](roadmap-sprint-evidence-2026-12-19.md) · [Improvement list](roadmap-sprint-improvements.md) · [Main roadmap](ROADMAP.md)

Update this checkpoint after each independently verified user-facing slice. Record the exact branch SHA and open gates rather than claiming the roadmap is complete. Work only on the existing sprint branch; no Actions, merge or production changes.
