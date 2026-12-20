# Review Tally in five minutes

[Project brief and rubric](../IAIB-2026-StudySprint.md#10-evaluation--100-marks) · [Local setup](../../README.md#run-locally) · [Fictional screenshot gallery](../assets/screenshots/README.md) · [Tools and credits](tool-disclosures.md) · [2:45 recording draft](recording.md)

Use a fresh browser profile and choose **Open TALLY** on Home. The [gallery](../assets/screenshots/README.md) includes 24 historical roadmap images alongside versioned historical captures. These show fictional data in local Chromium. See the [competition walkthrough](competition-demo.md) for a timed demo.

## The Science example

1. On Dashboard, choose **Try sample data**. The three fictional sessions total **3 h**, **30%** of the 10-hour goal; **7 h remain**, and Science is due for revision.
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

The v1.4.0 source on main integrates the dashboard redesign, separate local profiles, Focus and Lumi (PRs #27–29). For the current judge-facing description and full tool inventory, use the [root README](../../README.md); the walkthrough above remains valid on the original profile. Older screenshot galleries and test reports are historical, not evidence of the latest deployment. The current branch verification is recorded in the [readiness report](../planning/v1.4.1-readiness.md). The timed script is not a completed recording.
