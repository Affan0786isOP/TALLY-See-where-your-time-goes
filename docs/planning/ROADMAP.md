# TALLY · Master roadmap

Planning baseline · 19 December 2026 · Owner: Affan

Tally helps students record study time, understand confidence and choose what to revise. Keep the core free, non-commercial and useful without an account. Preserve the local-first workflow, readable typography, accessible motion and the student's ability to correct their records.

## Release sequence

This is the agreed planning order. Feature lists are candidates until scoped in a release plan. No delivery dates or publication approvals are implied.

| Version | Student outcome | Candidate scope | Evidence before release |
| --- | --- | --- | --- |
| 1.1.2 · on main at baseline | Review study progress | Sessions, goals, charts, confidence, reminders, history, streaks, exams and themes | [Change history](../../CHANGELOG.md) |
| 1.2.0 · Affan approved [f15db80](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/18) on 19 December 2026 · integration pending | Understand Tally and open the app | Home, About, shared navigation, visual consistency and fictional examples | Verify returning users, storage isolation, both themes and app regressions. [Working plan](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/blob/669477c9eca1d487d19a434a315ccabc11b0cd88/docs/planning/v1.2.0-home-and-about.md) |
| 1.3.0 · design approved, handoff prepared | Turn focused time into reviewed study records | [Focus timer](v1.3.0-focus-timer.md), recovery and explicit confirmation | Verify the merged v1.2.0 baseline, S0, B2, FT and V3 cases plus existing entry and storage checks |
| [1.4.0 · planning](v1.4.0-data-protection.md) | Protect and move study records | Approved scope D includes JSON backup and restore, CSV export and undo of the last restore. Backups include preferences, presets and pending reviews. Active and paused timers stay on the original device. Restore replaces data after preview; undo lasts until the next edit or seven days; block unsafe replacement to preserve prior undo. Inline Dashboard reminders require 10 new sessions and 30 days, with student-selected snooze and a default-on Settings toggle. Affan approved the reconciled safeguards. UI/UX planning is open at §2.1 Your data. Implementation awaits v1.3 checks and design approval. | Verify round trips, preview conflicts, invalid input, spreadsheet safety and undo after reload |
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

- **v1.2.0** · [Remote handoff at 669477c](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/blob/669477c9eca1d487d19a434a315ccabc11b0cd88/docs/planning/v1.2.0-handoff.md). Home, About, shared navigation, app styling and 20 screenshots are on the version branch. The handoff records local results, not hosted CI. The [continuous Home plan](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/blob/669477c9eca1d487d19a434a315ccabc11b0cd88/docs/planning/v1.2.0-home-and-about.md#home) follows that implementation. Review the newer [Phase 2 Home gallery](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/2ab228558623233bdae59f66ab5b06d1f6404622) before further changes. About needs separate visual review. Check for newer remote and unpushed local work before resuming.
- **v1.3.0** · [AF-01–08](v1.3.0-focus-timer.md#affan-decisions) and all [16 remaining screens](v1.3.0-focus-timer.md#approved-focus-review-register) approved. The earlier mobile dark study is superseded. See the handoff below.

## Focus v1.3.0 T3 handoff · 19 December 2026

**Baseline check pending.** Main was at v1.1.2 (`7f4e0fd`). The v1.2.0 Home and About branch reached `2ab2285`, beyond the historical `669477c` handoff. Neither snapshot qualifies as the merged baseline.

1. S8 packaged the four running Pomodoro references (desktop and mobile in both themes), desktop Countdown and Stopwatch, and the 16 numbered PNGs with index.html. Check the archive digest against the register. Keep these design inputs separate from test screenshots.
2. Once v1.2.0 merges, record the exact main SHA, scripts, schema, recovery keys, fixtures and current planning links. Run existing checks on that clean baseline and record failures before making changes.
3. Follow [Focus sections 3–4](v1.3.0-focus-timer.md) and [Round 6 assignments](v1.3.0-claude-audit.md#round-6--af-09-and-section-4-audit-claude). S0 must resolve the write and fallback risks before S1–S6. Keep S1 as the sole storage editor.
4. S7 and S8 should record B2, FT-01–20 and V3-01–08 by SHA, environment, steps, expected result, observation and evidence. Pair 01–09 with settings and view tests, 10–12 with review and recovery, and 13–16 with failure and completion tests.
5. Stop for independent S9 review before integration into main. Include unresolved risks and skipped cases. No release approval is implied.

Current evidence for Focus remains **NOT RUN**. The design register is verified. [T3 handoff](v1.3.0-T3.md) prepared. TALLY-Focus-T3.zip includes the two plans, 22 references, gallery, blank evidence matrix and SHA-256 manifest. Archive integrity checked. Revalidate after the full series lands.

## v1.2 integration status · 19 December 2026

[Home and About #18](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/18) targets v1.2-integration. [Series #19](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/19) targets main. Both opened as drafts. The integration branch carries the updated contributor guide, PR template and CI triggers. Start subsequent versions from verified integration merges. Keep all version branches.

Hosted checks [84](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/actions/runs/50422458408) and [85](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/actions/runs/50422520051) did not start. GitHub Actions is optional for v1.2. Use local verification for each candidate and the integrated revision. Record commands, environment, SHA and results in the PR.
