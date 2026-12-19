# Focus clock foundation

The pure engine has no app route, browser scheduling, notification permission, or write path. Use monotonic foreground time, bounded wall-clock recovery, and immutable end dates in the student's local time zone. Label a completion “while away” only when the estimated deadline is strictly after a recorded hide time and no later than the recovery sample. Unknown evidence and deadlines already due at hide are recovered, not while away. Review proposals preserve elapsed time and report a cap conflict rather than silently truncating or saving.

Evidence: 25 focused cases passed, strict scoped typechecking and lint passed, independent midnight / pause / wall-clock jump / rounding / cap probes passed, and the exact staged runtime slice plus CSV passed the full local check (545 unit/component tests in 31 files, build and budgets). Browser sleep/reopen, storage wiring, notifications, and session submission through Focus are not established by this slice.
