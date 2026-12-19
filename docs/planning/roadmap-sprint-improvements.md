# Tally sprint · improvement backlog

This is the review-branch improvement loop, not a release claim. Affan paused at 2:28 p.m. IST and resumed work at 2:36 p.m. IST on 19 December. The same private branch and local-only limits apply. Keep remaining proposals behind their verification gates. Check the [master roadmap](ROADMAP.md) for wider version plans.

| Priority | Finding and decision | Implementation and acceptance |
| --- | --- | --- |
| P0 | Manual study data can lose an acknowledged save across tabs. | Keep the actual-form race harness opt-in. Prototype transaction-backed receipts out of the app: a stale draft or pending/ambiguous write refuses and remains available. Test before reserve, after reserve, after primary write, and after receipt acknowledgment. Re-run actual add/add, daily cap, edit/delete, other settings, reload and a real older-tab actor on the same origin before any shared writer rollout. Do not migrate study data automatically. |
| P0 | Partial or conflicting reads can show valid-looking rows. | Gate CSV on the app's verified readable snapshot, not the displayed count; withhold download when source records cannot be confirmed. Test both Dashboard and History with fictional unreadable nonempty data. |
| P1 | Exporting everything currently requires going through History. | Add a shared, all-sessions export control to Dashboard's existing Your data area. Preserve recovery/sample/reset behavior. Test explicit click, filename/bytes, no storage mutation, no upload, empty and unreadable cases. |
| P1 | Focus storage and real study writes need different proofs. | Use the verified Focus-only IndexedDB transaction primitive. Before wiring a shared timer, ensure known state, correct profile/reset fencing, keyboard and route continuity, and no auto-save. Keep the tab-only controller behind explicit consent and a known eligible scope. End-to-end review/session save remains gated on safe study writes. |
| P1 | Backup framing is not schema validation. | Confirm real settled nested schema, validate each known field from fictional files, preview only, cover size and legacy/future handling; leave restore/undo disabled until read-back and crash/older-tab checks pass. Never claim a file was saved when the download was only requested. |
| P2 | Real spreadsheet apps can import escaped text differently. | Run DP-16 separately with recorded Excel/Sheets/LibreOffice/Numbers versions and locales. Use fictional formulas, Unicode, embedded lines, dates and numbers. |
| P2 | Browser-width checks don't establish physical-device behavior. | Recheck 320 px and desktop keyboard flow across engines and short real-phone viewports; measure the route actually shipping, not just fixture CSS. |
| Later | More charts or forecasts should not outrun reliable records. | Start v1.5 with an explainable calendar-period comparison only after backup/restore gate. Keep later study planning, customization, milestones, accessibility and v2.0 exploration explicitly separated in the master roadmap. No accounts, sync, AI, analytics, SEO, or external data by default. |

Improvement updates: record the chosen problem, observation, why now, exact commit, fixtures, test command, and remaining limitations. Re-evaluate after every verified implementation. Never use a sample result to claim all browsers, devices or stored user data are safe.

The Manage exams keyboard focus defect was resolved and verified in the [final runtime](roadmap-sprint-review.md#full-browser-rerun-after-the-focus-fix).

Home and About fit a 320 px viewport in the 200%-text simulation, with links and keyboard destinations preserved. [Exact reflow checks](roadmap-sprint-review.md#public-entry-reflow-at-enlarged-text).
