# Focus run data validation

A restored clock must match the exact settled `FocusRun` discriminants and phase/round/timing fields. Reject unknown, non-serializable or internally contradictory states rather than overwriting them. Preserve real paused, waiting and recoverable runs, including legitimate wall-clock/date reversals; do not apply current round preferences retroactively to completed rounds. This validates one run only after a supported outer schema is known, not a whole store, review list, reset marker, or user migration.

36 validator cases and 25 existing timer tests passed; full local check with this slice passed 735 unit/component tests (48 files), lint, typecheck, build, bundle budgets, QA IDs and fonts. Retained store versions, actual App navigation, periodic persistence and real history recording still require separate tests.
