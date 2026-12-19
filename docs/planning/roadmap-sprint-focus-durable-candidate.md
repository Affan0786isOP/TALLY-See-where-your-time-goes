# Focus timer candidate · December 19, 2026

This increment exercises the real App shell, timer workspace and a durable Focus-only IndexedDB controller on a disposable test origin. Normal App boot still has no Focus route. The existing `focusFixture` seam mounts this production-candidate component only from the browser test entry point, not from production assets.

## Decisions

- The existing pure timer handles elapsed time, pausing, resuming, Pomodoro phase transitions and elapsed-time warnings. The timer uses a per-tab monotonic reading while visible and a conservative recovered anchor after restart.
- A validated IndexedDB envelope stores an active run, one pending review or a retained idle generation. A mutation checks the exact observed generation and active/review identity inside its read/write transaction. No command is replayed on a peer's replacement; no transition becomes visible until commit. Discard uses the generation on which its confirmation opened.
- Unknown storage blocks controls. An unconfirmed command requires an explicit storage recheck instead of an automatic retry. No temporary fallback is offered in this candidate; an unreadable store is not evidence that no durable Focus run exists.
- Focus does not read or write `tally.data`, its recovery key, or History. Existing study clear and the gated whole-product reset are unchanged. The isolated tests never invoke the study clear control; a whole-product reset must not advertise success based on this candidate.

## Activation gates

No default route, History transfer, migration, whole-product reset, Restore or Undo is authorized by this candidate. Whole-product reset still needs a durable marker, older-tab/profile fencing, interrupted-reset recovery and exact multi-store scope/confirmation. The current IndexedDB primitive handles blocked requests and normal aborts, but has no hard open/transaction response deadline. Verify indefinitely stalled or ambiguous requests, then establish eligible production fallback. Audio, notifications, device/fullscreen behaviors and full Focus screen and QA matrices are not verified by this slice.

## Local verification

Tested against the saved-sessions comparison checkpoint on Node 24.18.0. Type checking and targeted ESLint passed. The existing Focus domain, storage and workspace/controller unit/component suite passed 107 tests. The App-shell candidate matrix passed all 12 cases: three scenarios each in Chromium at 320 and 1280 px and Firefox and WebKit at 1280 px. It exercised countdown pause/resume across route and page reload, one automatic pending review with exact fictional study bytes preserved, stale peer discard refusal, unavailable storage refusal and hidden Focus on the normal entry point. This is not a hosted, physical-device or whole-product launch check.
