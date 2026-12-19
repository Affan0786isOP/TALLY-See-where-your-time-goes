# Focus storage spike · 19 December 2026

Local evidence against the v1.2.1 runtime/test baseline at `24e5a4f3eef8b551018aec0ab643b629047e5dfb` plus the targeted spike source. Neither the Focus IndexedDB adapter nor the writer gate is wired into the app.

## S0 decision

**Web Locks plus localStorage failed the freshness requirement.** Each trial opened two same-origin pages in a fresh browser context, shared one start barrier and exclusive lock, and attempted 500 read/increment/write callbacks per page. Success required every sequence number 1 through 1,000 exactly once and 1,000 in both tabs after reload.

| Engine | Lock/localStorage trials passing | Actual value after reload |
| --- | ---: | --- |
| Chromium 158.0.8127.0 | 20/20 | 1,000 in each page |
| Firefox 162.0 | 0/20 | 880–989; 11–120 duplicate/missing increments per trial |
| WebKit 27.2 | 0/20 | 664–869; 131–336 duplicate/missing increments per trial |

Proceed with the approved Round 6 **Focus-only IndexedDB** fallback. Focus database writes use a transaction, validate existing state, and acknowledge only after completion. Do not treat Web Locks as proof of a fresh localStorage read.

`tally.data` and recovery remain untouched by the Focus-only adapter. The frozen F2 plan is not an atomic save. Before enabling session transfer, cross-store reset or v1.4 restore/undo, prove fresh app snapshots, safe older-tab handling, generation and reset fencing, and crash/retry behavior. Keep ambiguous data available for review. A missing lock or unreadable guard must not grant shared write access.

## Reproduction

Tested on Debian 13, Node 24.24.0, npm 11.21.3 and lockfile Playwright 1.66.0 using a separate Chromium binary and the Playwright Firefox/WebKit builds. The setup resolved missing browser runtime libraries and unwritable cache paths outside the source tree; launch errors were not counted as storage failures.

Build the exact candidate, then run only the opt-in spike file. The regular browser regression config excludes these spikes:

```sh
TALLY_S0_SPIKE=1 npx playwright test --config playwright.qa.config.ts focus-lock-spike --project chromium-1280 --project firefox-1280 --project webkit-1280
TALLY_S0_SPIKE=1 npx playwright test --config playwright.qa.config.ts focus-idb-spike --project chromium-1280 --project firefox-1280 --project webkit-1280
```

The Focus-only IndexedDB probe repeats concurrent trials with the adapter, checks the full trace and post-reload state, and verifies abort, invalid-state and unavailable-storage outcomes. A separate fictional study record is preserved byte-for-byte. Chromium, Firefox, and an independent WebKit run each passed 21/21 cases: 20 two-tab trials and one abort/validation/unavailable-storage test. This supports Focus-only transactions, not live study-record commits.

## Scope and outstanding evidence

- Guard coverage: 23 pass. Includes numeric 1.10 comparison, a newer primary or reset marker arriving while a lock is queued, denial, unknown envelope, refusal without locks, and no auto-retry after an uncertain outcome.
- F2 pure plan: 14 pass. Detects exact, absent, partial or edited batch rows, generation mismatch, and daily overflow without writing data.
- The isolated S0 source passed build, lint, type checks, all 532 unit/component tests, budgets, 229 QA IDs and font checks before adding F2. No combined application verification is implied.
- Physical devices, app-level save/reset races, tab-only consent, older tabs, failure at each cross-store write, and release evidence remain NOT RUN.
