# Review Tally in five minutes

[Project brief and rubric](../IAIB-2026-StudySprint.md#10-evaluation--100-marks) · [Local setup](../../README.md#run-locally) · [Fictional screenshot gallery](../assets/screenshots/README.md) · [Tools and credits](tool-disclosures.md) · [2:45 recording draft](recording.md)

Use a fresh browser profile and choose **Open TALLY** on Home. The [gallery](../assets/screenshots/README.md) includes 24 unreleased roadmap images alongside versioned historical captures. These show fictional data in local Chromium. See the [competition walkthrough](competition-demo.md) for a timed demo.

## The Science example

1. On Dashboard, choose **Load sample data**. The three fictional sessions total **3 h**, **30%** of the 10-hour goal; **7 h remain**, and Science is due for revision.
2. Log **Science, today, 30 minutes, confidence 4** and save. Dashboard reaches **3 h 30 min**, **35%**, with **6 h 30 min remaining**. The reminder clears, but the earlier **1/5** stays in the all-time confidence summary. A new revision session is not a claim of mastery.
3. Reload, find the new record in **History**, and edit it to 45 minutes. Dashboard reaches **3 h 45 min (37%)**. Then use **More** to delete only the new record: Dashboard returns to **3 h (30%)** and Science is due again.


### Mobile evidence: the same fictional profile before and after

<p>
  <img width="260" src="../assets/screenshots/sprint-science/science-before.png" alt="Before: 3 hours of 10 logged, 30%, Science due and earlier confidence 1 out of 5.">
  <img width="260" src="../assets/screenshots/sprint-science/science-after.png" alt="After a 30-minute Science session: 35%, no revision due, and the same earlier 1 out of 5.">
</p>

[Capture notes and exact build](../assets/screenshots/sprint-science/README.md). Local phone-width emulation on the unreleased sprint, not a physical phone or hosted check.

## Six required features

| Requirement | What to try and expect | Reproducible browser check |
| --- | --- | --- |
| **F1 · Add an entry** | Submit a blank form first: it explains missing fields and saves nothing. A valid date, subject, positive whole minutes and confidence 1–5 save one session. | [Entry: F1-01/02 and F1-09/10](../../tests/e2e/entry.spec.ts) |
| **F2 · Saved history** | Reload or reopen in the same browser profile and site origin. History still lists sessions with the newest dates first. | [History: F2-01 and F2-04](../../tests/e2e/history.spec.ts) · [Full browser restart](../../tests/e2e/restart.spec.ts) |
| **F3 · Edit and delete** | Correct a session’s duration, then delete it via **More**. Dashboard figures recalculate; other entries remain. | [Edit: F3-01/11 and F3-08/09](../../tests/e2e/edit.spec.ts) · [Reminder recalculation](../../tests/e2e/reminder-integration.spec.ts) |
| **F4 · Filter or search** | Search for Science, or filter by subject and date. Both date endpoints are included. The list changes, not the weekly total. | [Filters: F4-02/03/04/05](../../tests/e2e/filters.spec.ts) |
| **F5 · Goal and dashboard** | Edit the weekly goal. Confirm the progress bar, total and subject chart use today and the previous six local dates. The lowest recorded confidence is shown separately. | [Dashboard: weekly totals, subject chart and F5-11](../../tests/e2e/dashboard.spec.ts) |
| **F6 · Smart alerts** | Check both the date-based Science reminder and time remaining to the weekly goal. Adding, editing or deleting the fictional session changes the relevant feedback. | [Sample alerts and goal feedback](../../tests/e2e/reminders.spec.ts) · [Date, edit and delete cases](../../tests/e2e/reminder-integration.spec.ts) |

**Optional:** Add an exam for tomorrow under **Study tools** and check the Dashboard countdown. The study streak uses distinct logged days.

## Source and test evidence

- [v1.2.1 source baseline](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/tree/24e5a4f3eef8b551018aec0ab643b629047e5dfb): the core walkthrough above. The first twelve versions were reconstructed during migration; their PR dates describe that migration. [PR #19](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/19) brought the Home and About series into main at [bc9ffb6](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/bc9ffb6658919f35cae485662d74941e1453b21e).
- **Unreleased sprint:** CSV exports and the manual revision shortcut are enabled in this branch build. Persistent Focus, Restore and Undo are not. See the [checkpoint](../planning/roadmap-sprint-checkpoint.md), [local evidence by revision](../planning/roadmap-sprint-review.md), [changelog](../../CHANGELOG.md) and [version history](../../HISTORY.md).
- The exact walkthrough was [rehearsed locally on desktop and at 320 px](../planning/roadmap-sprint-review.md#judge-walkthrough-on-the-sprint-build). For a local rerun, follow the [verification commands](../../README.md#verify) and record SHA, Node version, browser and outcomes. Phone-width browser tests are not physical-phone or hosted proof. The [brief’s artifact checklist](../IAIB-2026-StudySprint.md#9-what-to-submit) is separate; nothing here claims a published app, accessible video, or a completed submission.

## Sprint review is separate from submission

**834** local tests passed. The updated app passed **545** default Chromium checks (five expected skips) and **312** checks in the separate Chromium, Firefox and WebKit suite. These local suites overlap; neither verifies hosted or physical-device behavior. The [runtime evidence](../planning/roadmap-sprint-review.md#full-browser-rerun-after-the-focus-fix) is for this private review branch. The video link, signed-out source and app links, and submission receipt remain separate. The recording draft is not a finished video.
