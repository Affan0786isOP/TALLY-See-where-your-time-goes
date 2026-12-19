# v1.8 private return-after-gap recap proof

This is a pure logic proof, not a new app section. The existing Dashboard already has week totals and streaks; the distinct signal here is returning to the log after an interval with no record. An eventual private disclosure could say “You logged a session on 16 December after 3 days with nothing logged.” Do not infer attendance, effort, missed days, or mastery.

Use the latest qualifying return in 30 inclusive local calendar dates (today through today minus 29), with at least three intervening days and a real preceding distinct confirmed date. That preceding date can lie before the window. Ignore valid future dates, collapse duplicates, and fail closed on invalid dates or partial, stale, or unavailable inputs. Recompute after edit or delete. No telemetry, sharing, timer, publication, persistence or new settings. Review actual placement separately rather than crowd Dashboard.

Twelve fictional tests cover exact gap counting, local midnight, inclusive window boundaries and older anchor, latest return, multiple records on a date, future dates, unconfirmed/invalid input and deletion. Isolated complete check passed 805 cases, with identical emitted files before and after the unused selector was added. No physical-device or hosted checks are applicable to this pure module.
