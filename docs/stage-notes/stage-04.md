# Stage 04 — Saved History

Affan requested continued development without opening pull requests. Work locally on stage/04-history from 0de2d76, the independently approved Stage 3 head. No PRs, watches, pushes, merges, deployment or publication. No CI waivers.

Read the Stage 4 row in docs/README.md, 4.3 A, 5.1 ordering, 5.10 restart and relevant test rows. Use Ponytail 5.3.3 at ~/.claude/plugins/cache/ponytail/ponytail/5.3.3/AGENTS.md.

| Owner | Package |
| --- | --- |
| Sonnet | src/features/history, src/app, src/styles, tests/e2e/history.spec.ts. History by day, ordering and subtotals, accessible long text, empty/error states, tests first. |
| Hydrogen | tests/fixtures/history.ts only. Export typed Session[] named historyH, sampleS, restartSessions. Dates relative to fictional 2026-12-16. restartSessions is Maths 60 then Science 30 both on 16 Dec, Maths created later. |
| Astra | tests/e2e/restart.spec.ts for F2-05, integration and docs. |
| Opus | Independent local review after integration. |

F2-01–05, NAV-06, MOB-F2, F1-23, SEC-01/02/04. F2-06/07 follow with edit and delete. Keep sample loading for Stage 9. No inert placeholders for later features.

Graph Verify C-Users-affan-OneDrive-Documents-CODING-PROJECTS-UpGrad-Projects generation 12:53:07Z. Single results page for App, useShell, formatDuration, getChromiumLaunchOptions. Checked coverage for app, domain, browser fixture, Playwright config and History scope. Unresolved calls in App. Verify source when editing. App receives committed sessions from useShell, week.ts supplies formatDuration.

Checkpoint c1bae2a. Grouped History and restart tests implemented. Local npm run check passed 132 Vitest tests, lint, types, build, budgets, QA IDs and fonts. Four-worker Playwright passed 110 checks at both widths. The two restart cases exceeded 30 seconds before allowing more time for two cold launches. The backup-only regression failed before the storage status fix.

Opus approved c1bae2a0641be1a781b05318e0c1e9bd56c1e431 from a clean archive. The independent check passed all 132 unit tests and all 110 browser tests with two workers and no retries. F2-05 took 50.6 seconds on desktop and 72.9 seconds on mobile against a 90-second limit. Opus traced source directly and applied Ponytail criteria inline. No separate graph audit ran. Two follow-up storage tests on stage/05-corrections distinguish skipped sessions from a goal-only repair.
