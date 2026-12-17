# 7A — Verification bindings

[7B](7B-qa-plan.md) contains the reconciled primary map and release gates. [1.5](../phase-01/1.5-acceptance-tests.md) contains 229 cases including conditional bonuses. No application results claimed.

## 7.1–7.3 · Additions to the original 218

| Primary layer | IDs | Assertion and point of execution |
| --- | --- | --- |
| Unit | V-01, V-04, V-06 | Parse minute-only goal and 0.05 hours as 1 and 3 minutes respectively. Count 60 vs 61 book emoji by code point. |
| Component | V-02, V-03 | Blur 7.5 h into 7 h 30 min, save 450 once. Reject simultaneous 7.5 h and 30 min. |
| Component | V-05 | With History filtered to Maths, 1,440 Science minutes block another minute. |
| Component | F5-33 | Create maths then Maths. Verify chart and filter label revert on deleting the newer record. Include due reminders with the clock advanced three days. Tie on createdAt selects higher ID. |
| Component | F6-22 | At 720/600 assert icon, exact “Weekly goal reached! 2 hours over”, 120% text and full bar. At 600 show no surplus. |
| Browser P1 | MOB-07–09 | Extend the existing phone Dashboard journey with the measurements below. |

Totals: 87 unit, 97 component, 45 browser. Assert one primary assignment per ID in CI. Keep conditional exclusions explicit. Use roles and accessible names, scope actions to the matching date and record, and use saved fixtures as independent oracles.

## 7.4–7.5 · Journeys and measurements

- In Chromium Light at both widths run 7B P0/P1. Follow Add session → inline error → save → History → Edit → More → cancel then confirm deletion. Combine filters on H, verify matched subtotal and clear. Reopen the goal editor, test the preview, then save. Expand daily rows and confirm the weekly sum. Verify F6-11 shows Maths once followed by English, Science and Art without disclosure. Verify the two-result rollover in 5.8.
- MOB-07 at 320×640: scroll until tabs stick at top. Measure visible content between the bottom of top obstructions and the top of the bottom dock, allowing for safe areas once. Require at least 320 CSS px. MOB-08: at 320×559 and separately enlarged text at 320×640 ensure tabs scroll off and final controls stay reachable. MOB-09: use seven full dates and a one-minute goal. Check 1,008,000% in visible text and accessible description, text bounds, no clipping or horizontal scroll.
- Assert the 5.7 floor, exact bar and minute threshold separately, including 599, 600, 601 and 720. Verify all-time low survives a week change. Test exact tie order and latest spelling independently.

## 7.6–7.8 · Evidence

Seed 6A v1 and snapshot both keys. Run ST-01–15 and UX-16–17 per 7B, including corrupt primary plus occupied backup and failed second reset removal. Check normal-profile restart. If B2 ships, fail, retry, reopen and reject stale confirmation.

Check keyboard order, dirty Escape, restored focus, 2 px focus ring and gap, 14 px text, 44 px controls, 3.6 contrast pairs, one polite update and an instant reduced-motion final state. Keep 7B’s five-hour core split, 12 feature/width outcomes, Dark P0 plus axe, and Gate 12 browser, manual, font, performance and audit evidence. Record SHA, logs, screenshots and failures. No unrun case counts as passed.
