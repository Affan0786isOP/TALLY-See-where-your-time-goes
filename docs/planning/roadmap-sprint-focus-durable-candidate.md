# Focus timer candidate · December 19, 2026

This increment exercises the real App shell, timer workspace and a durable Focus-only IndexedDB controller on a disposable test origin. Normal App boot still has no Focus route. The existing `focusFixture` seam mounts this production-candidate component only from the browser test entry point, not from production assets.

## Decisions

- The existing pure timer handles elapsed time, pausing, resuming, Pomodoro phase transitions and elapsed-time warnings. The timer uses a per-tab monotonic reading while visible and a conservative recovered anchor after restart.
- A validated IndexedDB envelope stores an active run, one pending review or a retained idle generation. A mutation checks the exact observed generation and active/review identity inside its read/write transaction. No command is replayed on a peer's replacement; no transition becomes visible until commit. Discard uses the generation on which its confirmation opened.
- Unknown storage blocks controls. An unconfirmed command requires an explicit storage recheck instead of an automatic retry. No temporary fallback is offered in this candidate; an unreadable store is not evidence that no durable Focus run exists.
- Focus does not read or write `tally.data`, its recovery key, or History. Existing study clear and the gated whole-product reset are unchanged. The isolated tests never invoke the study clear control; a whole-product reset must not advertise success based on this candidate.

## Activation gates

No default route, History transfer, migration, whole-product reset, Restore or Undo is authorized by this candidate. Whole-product reset still needs a durable marker, older-tab/profile fencing, interrupted-reset recovery and exact multi-store scope/confirmation. The candidate bounds visible waits for open and transaction delivery at two seconds each. A late open is closed, late upgrades are aborted when possible, and a missed write completion is unconfirmed, not a rollback or permission to retry. The browser can suspend JavaScript callbacks: these deadlines do not cancel queued IndexedDB calls or prove that a timed-out write rolled back. A fresh explicit read re-establishes state, and an unchanged expired run needs explicit Check timer instead of automatic replay. Production fallback remains gated. Audio, notifications, device/fullscreen behaviors and full Focus screen and QA matrices are not verified by this slice.

## Local verification

Tested against the saved-sessions comparison checkpoint on Node 24.18.0. Type checking and targeted ESLint passed. The existing Focus domain, storage and workspace/controller unit/component suite passed 107 tests. The App-shell candidate matrix passed all 12 cases: three scenarios each in Chromium at 320 and 1280 px and Firefox and WebKit at 1280 px. It exercised countdown pause/resume across route and page reload, one automatic pending review with exact fictional study bytes preserved, stale peer discard refusal, unavailable storage refusal and hidden Focus on the normal entry point. This is not a hosted, physical-device or whole-product launch check.

### Bounded storage follow-up

The optional deadline primitive passed six focused tests covering stalled open, delayed or active upgrade, late read, late decision suppression, ambiguous put and successful completion. Twenty App-shell cases passed on Chromium 320/1280, Firefox 1280 and WebKit 1280. Browser failure injection distinguished a real commit whose acknowledgement was withheld from a truly aborted completion: the former was recognized only by an explicit fresh read, and the latter did not replay on that read or during polling. The user had to choose Check timer before the reached deadline could create the pending review. This replay fence covers the mounted observer; a freshly mounted tab independently reads persisted state and all mutations still use atomic generation/identity comparison.
