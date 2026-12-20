# Focus approval-case crosswalk (TALLY v1.3.0)

Maps the approval cases in [v1.3 audit Round 6](v1.3.0-claude-audit.md#round-6--af-09-and-section-4-audit-claude) (FT-01–20, S0–S9), [the v1.3 plan](v1.3.0-focus-timer.md) (B2-01–13, V3-01–08, 4.2a S0) and the [T3 handoff](v1.3.0-T3.md) to the integration and test paths that exist in the working tree. Companion to [ROADMAP-FOCUS.md](ROADMAP-FOCUS.md); run results live in [ROADMAP-VERIFY.md](ROADMAP-VERIFY.md). This file changes no status and claims no case complete.

## Reading this table

| Class | Meaning |
|---|---|
| **Integrated** | A spec drives the selected-profile Focus route in the normal app. The run record establishes which assertions ran and on which build and browser. |
| **Fixture-only** | Unit or component test, isolated candidate fixture, or opt-in spike. Not the normal app path. |
| **Missing** | No test found for the case, or for the unquoted part of it. |
| **Unrun** | The stated scenario has no recorded execution. A historic plan's NOT RUN label describes its evidence at the time. |

- The Focus acceptance run used Windows and one worker on `chromium-1280`. The main 19 journeys went from 13/19 to 17/19, then the two remaining journeys, FT-03 and FT-12, passed in a targeted rerun with FT-15 and FT-20. FT-18 audio denial passed separately in the planning batch. A later run recorded FT-15 and the FT-16 phone case on `firefox-320` and `webkit-320`. These runs overlap and cover the listed builds, browsers and scenarios. [Focus acceptance runs](ROADMAP-VERIFY.md#focus-acceptance-coverage-at-planning-tip-0a6b8470c632c613a28925652e963fe81f753301), [later receipt and retry runs](ROADMAP-VERIFY.md#selected-profile-receipts-and-retries-based-on-81f9ead3674ea9ab71e2a1a7c8f8b19416c8caf2).
- The normal `playwright.qa.config.ts` regression set includes `focus-acceptance`, `profile-focus`, `profile-focus-race`, `profile-focus-queue`, `profile-mini` and `profile-temporary` on Chromium, Firefox and WebKit at 320 and 1280. `TALLY_S0_SPIKE=1` selects the four opt-in spike specs instead. `restart.spec.ts` and `tests/qa/*` run separately.
- Spec paths are `A` = `tests/e2e/focus-acceptance.spec.ts`, `FR` = `tests/e2e/profile-focus-race.spec.ts`, `FQ` = `tests/e2e/profile-focus-queue.spec.ts`, `M` = `tests/e2e/profile-mini.spec.ts`, `P` = `tests/e2e/profile-focus.spec.ts`, `T` = `tests/e2e/profile-temporary.spec.ts`, `R` = `tests/e2e/restart.spec.ts`, `U` = `src/domain/focusTimer.test.ts`, `D` = `tests/qa/profile-database.spec.ts` (`tests/qa/profile-database.config.ts`), `RS` = `tests/qa/focus-run-restart.spec.ts` and `focus-pending-review.spec.ts` (`tests/qa/focus-run-restart.config.ts`).

## FT-01–20

| Case | Integration path | Test path | Class and gap |
|---|---|---|---|
| FT-01 one-tap 25:00 at 320 | Focus start | `A:39`; `P:124` Dashboard shortcut | Chromium passed with a 320 px viewport set in the case. |
| FT-02 triple click, saved destination, fullscreen | Dashboard, `ProfileTimer` | `A:54`, `A:379`; `P:107`, `P:124` | Chromium ran the persisted fullscreen preference and denied-fullscreen return to the same timer. The mini destination is exercised in FT-16. |
| FT-03 optional subject, no silent reuse | `FocusSubjectPicker`, `ReviewEditor` | `A:77`; `P:155`; `FocusSubjectPicker.test.tsx`, `ReviewEditor.test.tsx` | Chromium targeted rerun passed subject correction while running, paused and in review. |
| FT-04 preset CRUD, pin, fourth-pin replacement | `PresetManager` | `A:115`; `P:83`; `PresetManager.test.tsx`, `focusPresets.test.ts` | Chromium passed custom CRUD, fourth-pin replacement, reload and loading without starting. Unpin without deleting and the empty favourites presentation still need direct assertions. |
| FT-05 Classic estimate 6:10 pm | Focus estimate | `A:152`; `U:39` | Chromium passed the Classic estimate. |
| FT-06 first Pomodoro choice | Focus workspace | `A:167`; `P:65` | Chromium passed first-visit, unselected choices, no timer start on selection and no prompt on active reload. The prior Settings selection path still needs a direct assertion. |
| FT-07 transition change at next boundary | Settings panel | `A:190`, `A:206`; `U:157` | Chromium passed next-boundary application and the waiting-break case. The full entry-point, paused and catch-up matrix remains open. |
| FT-08 grouped vs separate rounds | `focusBatch.ts`, `ReviewEditor` | `A:220`; `U:232`; `focusBatch.test.ts` | Chromium passed the grouped/separate measured total check. The full round and mixed-subject examples retain their own gates. |
| FT-09 optional unfinished round, break finish | Review | `A:220`, `A:254`; `U:243` | Chromium passed exclusion of the unfinished round and finishing during a break without adding time. |
| FT-10 rounding table and tails | Review | `A:268`; `U:243` | Chromium passed 45 s ineligible and 100 s proposed as two minutes. The full rounding table and individual tails are wider than this browser case. |
| FT-11 boundaries 0/1/240/241 etc. | `FocusTimingForm` | `A:290`; `U:39`; `FocusTimingForm.test.tsx` | Chromium passed the tested countdown endpoints, invalid inputs and Pomodoro timing bounds. |
| FT-12 25-hour stopwatch correction | Review | `A:325`; `U:266` | Chromium targeted rerun passed measured 1,500 minutes, refusal, one unsplit row and editable correction. |
| FT-13 two pending reviews after restart and queue threshold | Profile timer, History | `A:349`, `FQ`; `RS`, `R:154`, `D:39` | Chromium passed two real reviews persisting over page reload, then a separate browser case with synthetic queue sizes 19, 20 and 21 loaded on real timer receipts. The reminder starts at 20, and a new timer starts without changing History. Full browser restart with two real reviews remains open. |
| FT-14 inline recovery once, no duplicate draft | `ProfileTimer` | `A:364`; `R:154`, `RS` | Chromium passed no dialog and one pending review over three reloads. The case leaves individual inline-message announcement counts open. |
| FT-15 pause in A vs Finish in B | Selected-profile Focus transaction | `FR`; `U:89`; `focus-run-spike.qa.ts:44,88` | `chromium-1280`, `firefox-320` and `webkit-320` passed one winning revision and receipt, stale loser refresh without replay, full persistent browser reopen and unchanged History and original-profile bytes. The winning branch may vary by run. |
| FT-16 mini timer actions, dock, narrow focus | Mini timer | `A:379`, `M`; `P:124` | Chromium passed Dashboard launch, pause and link to the same Focus timer. The dedicated 320 px case passed in the Chromium expiry batch and on `firefox-320` and `webkit-320` for Start break, dock clearance and editing-field visibility. Heading focus after Open Focus is a separate assertion. |
| FT-17 fullscreen denied, Review in fullscreen | Fullscreen | `A:398`; `P:107` | Chromium passed expanded fallback across a phase transition with Review available. Native fullscreen device behavior remains separate. |
| FT-18 completion title, sound, no PiP | `focusSound.ts` | `A:416`, `A:452`; `focusSound.test.ts`, `useTemporaryFocus.test.tsx` | Chromium passed completion, sound off by default and no stopwatch sound setting. Audio denial passed separately. PiP and notification-permission absence with sound enabled still need direct assertions. |
| FT-19 mode selector locked during run | Focus workspace | `A:433`; `FocusWorkspace.test.tsx` | Chromium passed paused selector and digits locks, then idle controls after discard. |
| FT-20 Clear all lists run and pending | Reset | `P:176`; `P:83`, `D:123` | Chromium targeted rerun passed stale reset refusal after completion, refreshed pending count, confirmed reset and unchanged original-profile bytes. Per-step interruption and partial-failure handling remain wider cases. |

## B2-01–13

| Case | Integration path | Test path | Class and gap |
|---|---|---|---|
| B2-01–05 active time, refresh, reopen, background, paused | `ProfileTimer` | `U:53`; `P:7`; `R:154`; `RS`; `FR` | The dedicated restart cases ran on Chromium. FT-15 added persistent reopen of one race winner on Chromium, Firefox and WebKit. The exact seven-active-minute sequence and background-tab case remain separate. |
| B2-06 confirm once | review | `P:7`, `D:39` | Integrated; `D:39` ran 24/24 on 3 engines per ROADMAP-VERIFY. |
| B2-07 missing confidence stays editable | `ReviewEditor` | `ReviewEditor.test.tsx`, `A:77`, `A:325` | Fixture coverage plus targeted Chromium reruns. FT-03 asserts preparation is disabled until confidence is chosen, and FT-12 corrects an over-cap review before preparing it. |
| B2-08 1,420 + 25 rejected | `focusBatch.ts` | `U:266` | Fixture-only. App path Missing. |
| B2-09 repeat confirmation, no duplicate | `profileReview` | `D:39` | Integrated, 3 engines. |
| B2-10 23:50 start, completion date | `focusTimer.ts` | `U:78` | Fixture-only. Editable date UI Missing. |
| B2-11 30 s makes no zero-minute entry | Review | `U:243`, `A:268` | The exact 30 s boundary is fixture-only. Chromium exercised the related 45 s ineligible path. |
| B2-12 cancel reset keeps progress | reset | `P:176` is a different case | Missing. |
| B2-13 unconfirmed completion creates nothing | Review | `P:49`, `A:349`, `A:364`, `FR`, `FQ` | Integrated coverage includes completion, page reload and persistent reopen without History credit. The 19–21 queue fixture supplies synthetic reviews. |

## V3-01–08

| Case | Integration path | Test path | Class and gap |
|---|---|---|---|
| V3-01 two saves from the same state | `tally.data` writers | `tests/qa/tally-storage-race.spec.ts:73` via `playwright.storage-race.config.ts` (opt-in) | Unrun. No pass in ROADMAP-VERIFY. `roadmap-sprint-study-write-races.md` calls it expected-red on baseline. Goal/theme/exam variants only as fixtures in `tests/qa/*-authority.spec.ts`. |
| V3-02 phase change vs draft vs confirmation | Store | `U:89`; `focus-run-spike.qa.ts`; `D:39`; `FR` | FT-15 verifies a real same-revision pause/finish race. Simultaneous phase, draft edit, manual save and grouped/separate confirmation remain open as a combined app case. |
| V3-03 reset interrupted at each step | Reset | `P:176`; `R:139`; `profile-crash.spec.ts` | Chromium FT-20 verifies a completion racing open reset confirmation. Crash injection after each step and stale-tab resurrection remain separate. |
| V3-04 denied reads, quota, no locks, mixed tabs | storage | `T` (quota, consent, retry); `D:74` faults; `focus-candidate.qa.ts:74,87` | Integrated for quota/consent/retry. Disabled locks and old/new tabs Missing. |
| V3-05 sleep across deadlines, 60-minute hide | `focusTimer.ts` | `U:107`; `P:65` | Fixture-only for all modes. Integrated for one Manual case. Hidden-tab return events Missing. |
| V3-06 clock moves back and forward | `focusTimer.ts` | `U:64`; `T:87` (31-minute jump) | Fixture-only. Closed and paused app cases Missing. |
| V3-07 zone change and DST | `focusTimer.ts` | `U:78,184` | Fixture-only. Browser zone/DST Missing. |
| V3-08 320 px, themes, keyboard, motion, fullscreen | UI | `A:39`, `A:54`, `A:379`, `A:398`; `M`; `P:107` | Partial. Browser runs cover a 320 px start, narrow mini timer layout and editing behavior, and denied fullscreen with Escape return. Full keyboard, both themes, reduced motion, announcement checks and physical devices remain separate. |

## S0–S9

| Stage | Plan owner | Existing path | Class and gap |
|---|---|---|---|
| S0 lock freshness | Sol | `tests/e2e/focus-lock-spike.qa.ts`, `focus-idb-spike.qa.ts`, `focus-peek-spike.qa.ts`, `focus-run-spike.qa.ts` | The [historical spike](roadmap-sprint-focus-storage-evidence.md) at `24e5a4f` plus spike source used Debian 13, Node 24.24.0 and desktop Chromium 158, Firefox 162 and WebKit 27.2. Web Locks plus localStorage passed 20/20 on Chromium and 0/20 on each of Firefox and WebKit. Focus-only IndexedDB passed 21/21 per engine, including the fault case. The 23 guard unit passes support byte-preservation checks. The current-browser suspended-tab, deferred-read and cross-store compatibility gate remains open. |
| S1 storage | Sol, Opus gate | `focusDatabase.ts`, `focusWriterGate.ts`, `focusTimerStore.ts`, `profileFocus.ts`; `focusDatabaseDeadline.test.ts`, `focusDatabasePeek.test.ts`, `focusWriterGate.test.ts`, `D` | Integrated for confirm races and faults. Opus gate review Missing. |
| S2 timer engine | Sol | `focusTimer.ts`, `focusRunValidation.ts`; `U` | Fixture-only. |
| S3 review and pending | Sonnet | `ReviewEditor`, `focusBatch.ts`, `profileReview`; `A`, `FQ`, `P:7`, `D:39` | Browser evidence includes FT-08–10 and FT-13, with the full rounding table and synthetic queue caveats noted above. |
| S4 Focus page | Sonnet | `FocusWorkspace.tsx`, `FocusTimingForm.tsx`, `PresetManager`; `A` | Chromium acceptance records first-visit choice, timing inputs and selector lock. |
| S5 mini timer, fullscreen, sound | Sonnet | `ProfileTimer.tsx`, `focusSound.ts` | Partial. See FT-16–18. |
| S6 navigation, Dashboard, reset | Sonnet | `Dashboard.tsx`, `P:124`, `P:176` | Integrated, partial. |
| S7 fixtures and specs | Hydrogen | `A`, `FR`, `FQ`, `M`, `P`, `T`, `RS`, `D`, `focus-*.qa.ts` | Recorded FT runs are listed above. V3 and the full browser matrix remain open. `restart.spec.ts` and `tests/qa/*` fall outside the QA config. |
| S8 QA IDs, 7B, changelog | Terra | `scripts/check-qa-ids.mjs`, `docs/planning/ROADMAP-*.md` | ROADMAP-VERIFY records 229 original IDs and 20 Focus mappings as separate sets. ID reconciliation passed and does not establish execution of the browser journeys. |
| S9 final audit | Opus | none | Unrun. |

## Stale or conflicting records

- The plan and T3's NOT RUN notes predate the recorded S0 spike and describe a broader shipping gate. The historical experiment rejected Web Locks as a localStorage freshness guarantee and supported Focus-only IndexedDB on the tested builds. Separate read-only peek and saved-run spikes passed 15/15 and 9/9 across the three engines. F-021 still tracks live app and cross-version compatibility checks, including a suspended tab, a deferred first read and a 1.4 reset marker after primary removal. [Read-only peek](roadmap-sprint-focus-storage-peek.md), [saved-run spike](roadmap-sprint-focus-run-spike.md).
- `focus-candidate.qa.ts:74` and `focus-shell.qa.ts:42` assert that the normal App exposes no Focus route. ROADMAP-FOCUS now says the selected profile has one. Those candidate/shell configs (`playwright.focus-*.config.ts`) may be stale, and no run is recorded.

## Next evidence needed

1. Cover the remaining FT assertions and B2/V3 cases across the required browsers, widths and physical-device paths.
2. Extend the separate restart matrix to Firefox and WebKit for multiple real pending reviews. FT-15's persistent race case recovers one winning operation.
3. Run the V3-01 and current S0 compatibility scenarios and record the build, engine versions, counts and preserved bytes.
