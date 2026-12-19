# TALLY · Master roadmap

Planning baseline · 19 December 2026 · Owner: Affan

Tally helps students record study time, understand confidence and choose what to revise. Keep the core free, non-commercial and useful without an account. Preserve the local-first workflow, readable typography, accessible motion and the student's ability to correct their records.

## Release sequence

This is the agreed planning order. Feature lists are candidates until scoped in a release plan. No delivery dates or publication approvals are implied.

| Version | Student outcome | Candidate scope | Evidence before release |
| --- | --- | --- | --- |
| 1.1.2 · on main at baseline | Review study progress | Sessions, goals, charts, confidence, reminders, history, streaks, exams and themes | [Change history](../../CHANGELOG.md) |
| 1.2.0 · in progress | Understand Tally and open the app | Home, About, shared navigation, visual consistency and fictional examples | Verify returning users, storage isolation, both themes and app regressions. [Working plan](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/blob/669477c9eca1d487d19a434a315ccabc11b0cd88/docs/planning/v1.2.0-home-and-about.md) |
| 1.3.0 · product decisions approved | Turn focused time into reviewed study records | [Focus timer](v1.3.0-focus-timer.md), recovery and explicit confirmation | Verify the merged v1.2.0 baseline, S0, B2, FT and V3 cases plus existing entry and storage checks |
| 1.4.0 · proposed | Protect and move study records | JSON export and restore first, then consider CSV, printable reports, undo and offline installation | Round-trip records, preview conflicts, reject unsafe imports without loss and test offline updates |
| 1.5.0 · proposed | Understand patterns over time | Period comparisons, heatmap, confidence trends, goal forecast and weekly reports | Reconcile with History across local date boundaries, empty weeks and edited sessions |
| 1.6.0 · proposed | Choose the next useful task | Subject goals, exam planning, timetables, revision priority and spaced repetition | Explain each suggestion, allow overrides and test missed days |
| 1.7.0 · proposed | Adapt the workspace | Dashboard layout, themes, reminder settings, formats and language support | Reset preferences without losing records and verify accessible defaults |
| 1.8.0 · proposed | Celebrate progress without pressure | Optional milestones, personal bests, rest days and a private study recap | Opt out cleanly and preview any shared data |
| 1.9.0 · proposed | Prepare for wider use | Onboarding, help, accessibility, performance, error states and public documentation | Review privacy, device coverage and release evidence. SEO stays deferred pending approval |
| 2.0.0 · exploration | Evaluate connected features | Optional accounts, encrypted sync, calendar integration, native clients, AI and collaboration | Separate consent, privacy, cost and data architecture decisions before implementation |

## Priorities and boundaries

- Protect study data before adding complex analytics. If real learners depend on irreplaceable records, revisit whether backup and restore should move forward.
- Use transparent local rules first. A goal simulator can reuse the forecast calculations. Study Replay and yearly recaps can reuse verified analytics. Treat readiness estimates as suggestions, never predictions of exam results.
- Keep application hosting separate from AI development tools. Using multiple coding providers does not introduce a cloud dependency into Tally.
- Keep the competition candidate and its submission evidence distinct from later development. Check the [QA plan](phase-07/7B-qa-plan.md), [acceptance criteria](phase-01/1.5-acceptance-tests.md) and [tool ledger](../submission/tool-disclosures.md). Verify the exact candidate SHA, signed-out access, device checks, audits, video and receipt separately. A roadmap entry is not evidence of completion.

## Maintaining this plan

Record each approved decision in the corresponding release plan. Mark proposals, outstanding questions and test results separately. Reconcile this document with the current remote branch before implementation. Follow [CONTRIBUTING.md](../../CONTRIBUTING.md) for version branches and work commits. Keep ongoing v1.2.0 changes isolated. No release, merge or deployment is authorised by this file.

## Review checkpoint · 19 December 2026

- **v1.2.0** · [Remote handoff at 669477c](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/blob/669477c9eca1d487d19a434a315ccabc11b0cd88/docs/planning/v1.2.0-handoff.md). Home, About, shared navigation, app styling and 20 screenshots are on the version branch. The handoff records local results, not hosted CI. The [continuous Home plan](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/blob/669477c9eca1d487d19a434a315ccabc11b0cd88/docs/planning/v1.2.0-home-and-about.md#home) follows that implementation. Resume with the opening-to-week transition prototype in both themes and compare it with the current build. About needs separate visual review. Check for newer remote and unpushed local work before resuming.
- **v1.3.0** · [All eight product decisions](v1.3.0-focus-timer.md#affan-decisions) and the [approved mobile dark reference](../assets/references/v1.3.0/pomodoro-mobile-dark.png) are recorded. Other references, the T3 bundle and execution evidence remain outstanding. The [independent audit](v1.3.0-claude-audit.md) preserves earlier recommendations for context.
