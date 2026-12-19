# Review Tally in five minutes

[Project brief and rubric](../IAIB-2026-StudySprint.md) · [Screenshot gallery](../assets/screenshots/README.md)

On a first visit, choose **Open TALLY** on Home to reach Dashboard. Use a fresh browser profile so the example stays separate from personal study records. Follow the [local setup](../../README.md#run-locally) or start with the [screenshot gallery](../assets/screenshots/README.md).

## Check the study planner

| Action | Expected result | What to inspect |
| --- | --- | --- |
| On Dashboard, load sample data. | Three sessions total 3 hours. The 10-hour goal shows 30%. | The chart groups minutes by subject. Science is due for revision. |
| Add Science for today with 30 minutes and confidence 4. | The total reaches 3 hours 30 minutes. Progress reaches 35% with 6 hours 30 minutes left. | The reminder clears. The earlier 1/5 still appears in the all-time confidence summary. |
| Reload and search History for Science. | The saved entry remains in this browser. | Filtering the list leaves the weekly total unchanged. |
| Delete only the new 30-minute entry using More. | The total returns to 3 hours and 30%. | Check the reversal on Dashboard. |
| In Study tools, add an exam for tomorrow. | Dashboard shows the upcoming exam. | Return to Study tools to inspect the saved date. |

The Science example tests two different questions. The reminder reflects subsequent revision. The confidence summary preserves the lowest rating ever recorded in the remaining history.

## Trace a release

Start with the [changelog](../../CHANGELOG.md) for user-visible changes, then follow the [version history](../../HISTORY.md) to the commits. The first twelve versions were reconstructed during migration. Their PR dates describe that migration. [PR #19](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/19) brought Home and About into main at [bc9ffb6](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/bc9ffb6658919f35cae485662d74941e1453b21e).

For a local review, run the [verification commands](../../README.md#verify) and record the checked-out SHA, browser, Node version and results. The table above gives expected outcomes. See [tools and credits](tool-disclosures.md) for the development workflow and AI assistance.
