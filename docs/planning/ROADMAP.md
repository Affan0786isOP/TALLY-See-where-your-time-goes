# TALLY · Master roadmap

Planning baseline · 19 December 2026 · Owner: Affan

Tally helps students record study time, understand confidence and choose what to revise. Keep the core free, non-commercial and useful without an account. Preserve the local-first workflow, readable typography, accessible motion and the student's ability to correct their records.

## v1.3.0 integration scope

The roadmap sprint uses v1.3.0 for CSV, rescue text, daily activity, period comparison, manual revision entry and accessibility fixes. The original Focus plan below remains design history. Schedule its remaining work under a future version after shared writes and explicit review saves pass in the app. Later milestones retain their outstanding scope. See the [implementation ledger](roadmap-sprint-evening-wave.md).

## Sprint implementation status · 19 December 2026

The table below covers the private [one-branch sprint](roadmap-sprint-checkpoint.md), not a released version. All six mandatory StudySprint features passed the [local judge walkthrough](../submission/README.md#six-required-features). **834** local tests passed. The earlier keyboard-fix runtime passed **545** default Chromium checks (five expected skips) and **312** checks in the separate Chromium, Firefox and WebKit suite. These local suites overlap; neither verifies hosted or physical-device behavior. The mounted comparison runtime passed **868** local tests, **559** default Chromium cases (five expected skips), **354** overlapping cross-browser cases, and **12** separate standalone-card cases. See the [exact verification record](roadmap-sprint-period-comparison-card.md#full-local-regression). [Exact evidence and limits](roadmap-sprint-review.md#full-browser-rerun-after-the-focus-fix).

| Milestone | Working on the branch | Still open |
| --- | --- | --- |
| **v1.3 Focus** | Timer and review paths verified in isolated tests, including full browser restart and a single pending review with no History write. | [Durable timer and review](roadmap-sprint-focus-durable-candidate.md) and [atomic study writes](roadmap-sprint-atomic-study-candidate.md) are independently verified on test-only origins. Default activation, whole-product reset, profile handoff, and explicit Focus-to-History save still need a single authority and real-App verification. |
| **v1.4 Data protection** | CSV and read-only text rescue are active. Full JSON and read-only restore preview remain candidates. Reset markers, Undo eligibility and explicit versioned-copy checks are test-only. | A full usable backup schema, approved app placement, reliable restore/Undo and profile migration. |
| **v1.5 Patterns** | [Saved-sessions comparison](roadmap-sprint-period-comparison-card.md#mounted-saved-sessions-comparison) is mounted below Study time by subject. Exact adjacent local-date windows; known recovery or stale data withholds totals. | [Daily study activity](roadmap-sprint-daily-activity.md) adds verified per-date time. Confidence trends, forecasting, wider reports and final device checks remain open. |
| **v1.6 Revision** | Manual first-due shortcut prefills only the subject. | Opt-in exam context verified in isolation; whether to show exam context or reorder remains a product choice. |
| **v1.7–v1.8 Customization and recap** | Non-persisted appearance reset and opt-in private recap are verified in isolated fixtures. | User-facing scope and integration; neither is enabled. |
| **v1.9 Wider-use quality** | Keyboard (including Manage exams), enlarged-text public-page reflow, recovery-label and confidence-scale fixes, History breakpoint focus, exam action descriptions and forced-colors contrast; verified judge guide, screenshots and draft script. | Physical-device/assistive-technology checks, release artifacts and broader usability work. Offscreen History layout is not enabled. |
| **v2.0** | Local read/export behavior tested while already open and offline. | Exploration only; no cloud features or guaranteed offline launch. |

Affan paused at 2:28 p.m. IST and resumed work at 2:36 p.m. IST on 19 December. Affan restarted full roadmap work at 7:52 p.m. IST. Parallel work took place on isolated local copies; only the existing private branch received commits. The roadmap is **not complete**. See the [evening swarm evidence](roadmap-sprint-evening-wave.md) for the isolated editor, reset, copy and preview work. Actual shared-writer and older-profile gates remain open before enabling Focus-to-History, Restore, Undo or migration. Main, production, visibility and IAIB submission are unchanged.

## Release sequence

This is the agreed planning order. Feature lists are candidates until scoped in a release plan. No delivery dates or publication approvals are implied.

| Version | Student outcome | Candidate scope | Evidence before release |
| --- | --- | --- | --- |
| 1.1.2 · on main at baseline | Review study progress | Sessions, goals, charts, confidence, reminders, history, streaks, exams and themes | [Change history](../../CHANGELOG.md) |
| 1.2.0 · integrated [e11524c](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/e11524c919cd8c2de16a14c258b3cccc061d3316) | Understand Tally and open the app | Home, About, shared navigation, visual consistency and fictional examples | Verify returning users, storage isolation, both themes and app regressions. [Working plan](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/blob/669477c9eca1d487d19a434a315ccabc11b0cd88/docs/planning/v1.2.0-home-and-about.md) |
| [1.2.1 · integrated](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/20) | Read the redesigned About page | About redesign, separate from the original v1.2.0 page | Approved and verified at [83adfac](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/83adfac75d54162bcb58ca7475740f3458c91b33). See #19 for results |
| 1.2.2 · unassigned | No additional patch scheduled | v1.2 closed at 1.2.1 | Review any future patch against main |
| Focus · original v1.3 proposal, deferred | Turn focused time into reviewed study records | [Focus timer](v1.3.0-focus-timer.md), recovery and explicit confirmation | Verify the final v1.2 series baseline on main, S0, B2, FT and V3 cases plus existing entry and storage checks |
| [1.4.0 · planning](v1.4.0-data-protection.md) | Protect and move study records | Approved scope D includes JSON backup and restore, CSV export and undo of the last restore. Backups include preferences, presets and pending reviews. Active and paused timers stay on the original device. Restore replaces data after preview; undo lasts until the next edit or seven days; block unsafe replacement to preserve prior undo. Inline Dashboard reminders require 10 new sessions and 30 days, with student-selected snooze and a default-on Settings toggle. Affan approved the reconciled safeguards. Affan approved §2.1 A with all three actions visible. §2.2 Backup summary is open. Implementation awaits v1.3 checks and design approval. | Verify round trips, preview conflicts, invalid input, spreadsheet safety and undo after reload |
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

Record each approved decision in the corresponding release plan. Mark proposals, outstanding questions and test results separately. Reconcile this document with the current remote branch before implementation. Follow [CONTRIBUTING.md](../../CONTRIBUTING.md) for version branches and work commits. Keep each v1.2.x change on its own version branch. No release, merge or deployment is authorised by this file.

## Review checkpoint · 19 December 2026

- **v1.2.0** · [Home and About](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/18) approved and integrated. See the [gallery](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/tree/e11524c/docs/assets/screenshots) for the original design. The v1.2.1 redesign is a separate milestone.
- **v1.3.0** · [AF-01–08](v1.3.0-focus-timer.md#affan-decisions) and all [16 remaining screens](v1.3.0-focus-timer.md#approved-focus-review-register) approved. The earlier mobile dark study is superseded. See the handoff below.

## Focus v1.3.0 T3 handoff · 19 December 2026

**v1.2 merged.** [PR #19](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/19) reached main at bc9ffb6. Verify the current baseline before starting Focus.

1. S8 packaged the four running Pomodoro references (desktop and mobile in both themes), desktop Countdown and Stopwatch, and the 16 numbered PNGs with index.html. Check the archive digest against the register. Keep these design inputs separate from test screenshots.
2. Before starting Focus, record the exact main SHA, scripts, schema, recovery keys, fixtures and current planning links. Run existing checks on that clean baseline and record failures before making changes.
3. Follow [Focus sections 3–4](v1.3.0-focus-timer.md) and [Round 6 assignments](v1.3.0-claude-audit.md#round-6--af-09-and-section-4-audit-claude). S0 must resolve the write and fallback risks before S1–S6. Keep S1 as the sole storage editor.
4. S7 and S8 should record B2, FT-01–20 and V3-01–08 by SHA, environment, steps, expected result, observation and evidence. Pair 01–09 with settings and view tests, 10–12 with review and recovery, and 13–16 with failure and completion tests.
5. Stop for independent S9 review before integration into main. Include unresolved risks and skipped cases. No release approval is implied.

At the original T3 handoff, full Focus release evidence was **NOT RUN**. The design register was verified. The current isolated evidence and open release gates are listed in [sprint implementation status](#sprint-implementation-status--19-december-2026). [T3 handoff](v1.3.0-T3.md) prepared. TALLY-Focus-T3.zip includes the two plans, 22 references, gallery, blank evidence matrix and SHA-256 manifest. Archive integrity checked. Revalidate after the full series lands.

## v1.2 integration status · 19 December 2026

[Home and About #18](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/18) merged into v1.2-integration at e11524c. [Series #19](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/19) merged into main at bc9ffb6 on 19 December 2026.

T3 Code opened [v1.2.1-about-page #20](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/20) against v1.2-integration at e11524c. Affan approved visual review. Merged f85bfc5 at [83adfac](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/83adfac75d54162bcb58ca7475740f3458c91b33) with both parents and the source branch retained. Local checks passed with 509 unit and component tests, 448 Chromium passes and 4 desktop skips, and 270 cross-browser passes. See #19 for environment and commands. Focus stays at v1.3.0. The next open design decision is [Backup summary §2.2](v1.4.0-data-protection.md#22-backup-summary--decision-pending).

Start the next version from verified main. Keep the branch name, PR title and merge subject identical. Retain all version branches.

Hosted checks [84](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/actions/runs/50422458408) and [85](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/actions/runs/50422520051) did not start. GitHub Actions is optional for v1.2. Use local verification for each candidate and the integrated revision. Record commands, environment, SHA and results in the PR.
