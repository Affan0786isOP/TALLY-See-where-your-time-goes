# StudySprint competition delivery

[Brief and rubric](../IAIB-2026-StudySprint.md) | [Original ledger](ROADMAP-PROGRESS.md) | [Evidence](ROADMAP-VERIFY.md)

The rubric assigns 36 marks to F1-F6, 12 each to correctness, usefulness and design, 10 to code and repository, 13 to the video and 5 to extras. The checklist measures delivery tasks, not a predicted score. Use the original profile for the six required tasks. Only opt into the separate profile for the additional tools.

| ID | Status | Acceptance and evidence |
| --- | --- | --- |
| F1 | COMPLETE | Reject blank or invalid inputs, save valid dated sessions. Entry unit tests and core-gate. |
| F2 | COMPLETE | Newest first after reload and reopen. Core-gate and restart F2-05. |
| F3 | COMPLETE | Edit and delete with recalculation. Core-gate, edit and restart F3-11/F2-07. |
| F4 | COMPLETE | Combine subject, text and date filters. Clear without changing totals. Core-gate. |
| F5 | COMPLETE | Rolling seven days, per-subject chart, historical confidence and editable goal. Core-gate. |
| F6 | COMPLETE | Inactivity and remaining-time alerts change with records. Core-gate. |
| B1 | COMPLETE | Focus modes, presets, mini, fullscreen, editable review and single confirmation. FT-02/03/10-12, profile-focus, profile-review-draft and profile-review-fault. |
| B2 | COMPLETE | Activity, comparisons, reports and forecast with honest empty states. profile-activity-boundary and profile-reports. |
| B3 | COMPLETE | Exams, targets, timetable and priorities. profile-plan and profile-revision-exam. |
| B4 | COMPLETE | Appearance, reminders, opt-in progress, milestones and recap. profile-appearance, profile-progress, profile-recap and profile-revision-preferences. |
| B5 | COMPLETE | CSV and selected JSON download, replacement and Undo. profile-backup, profile-restore and profile-restore-reviews. |
| P1 | COMPLETE | Laptop and narrow phone, light and dark, keyboard, empty states and automated accessibility. Core-gate, shell and appearance tests. |
| P2 | COMPLETE | Lint, types, tests, production build, budgets, fonts, QA mappings and verified remote branch. |
| P3 | COMPLETE | Judge guide, tools, sample math and labelled screenshot gallery in README and docs/submission. |
| P4 | COMPLETE | [Timed English recording script](../submission/competition-demo.md) covering all six tasks. |

## External submission

The brief lists 19 December 2026, 11:59 PM IST. Confirm eligibility separately. No deployment, submission, repository visibility change or video upload is authorized. GitHub repository metadata confirmed PUBLIC on 20 December 2026. An unauthenticated HTTP request to https://tally.affan.co.in/ returned 200 with the Tally title on that date. This is not proof of incognito interaction, current deployed SHA, or availability through 27 December. Affan reported submitting the repository, live link and a Drive folder, but the final video upload, public video access, submission receipt and organizer acceptance of later changes remain unverified. The root README is judge-facing and now contains the description, all six requirements, screenshots, full npm dependency inventory and tool disclosures. See v1.4.1-readiness.md for fresh test evidence and remaining gates. The original roadmap retains all acceptance criteria, including DEFERRED-COMPETITION items.
