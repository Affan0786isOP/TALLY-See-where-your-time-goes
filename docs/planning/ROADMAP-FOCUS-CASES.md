# Focus approval-case crosswalk (TALLY v1.3.0)

Maps the approval cases in [v1.3 audit Round 6](v1.3.0-claude-audit.md#round-6--af-09-and-section-4-audit-claude) (FT-01–20, S0–S9), [the v1.3 plan](v1.3.0-focus-timer.md) (B2-01–13, V3-01–08, 4.2a S0) and the [T3 handoff](v1.3.0-T3.md) to the integration and test paths that exist in the working tree. Companion to [ROADMAP-FOCUS.md](ROADMAP-FOCUS.md); run results live in [ROADMAP-VERIFY.md](ROADMAP-VERIFY.md). This file changes no status and claims no case complete.

## Reading this table

| Class | Meaning |
|---|---|
| **Integrated** | A spec drives the selected-profile Focus route in the normal app. A run is established only where ROADMAP-VERIFY names its revision, engines and cases. |
| **Fixture-only** | Unit or component test, isolated candidate fixture, or opt-in spike. Not the normal app path. |
| **Missing** | No test found for the case, or for the unquoted part of it. |
| **Unrun** | A spec exists but ROADMAP-VERIFY has no passing record, or the plan marks it NOT RUN. |

- `tests/e2e/focus-acceptance.spec.ts` now names FT cases directly; `tests/e2e/profile-mini.spec.ts` adds FT-16 phone coverage. These source paths indicate intended coverage, not passing results. Other mappings below remain behavioral and may be partial. No checks were run for this update.
- Browser configuration: `playwright.qa.config.ts` includes `profile-focus` and `profile-temporary` on Chromium, Firefox and WebKit at 320 and 1280. It does **not** include `restart.spec.ts`, `tests/qa/*` or any `focus-*.qa.ts`. Those run through their own configs (Chromium-only unless stated).
- Spec paths: `A` = `tests/e2e/focus-acceptance.spec.ts`, `M` = `tests/e2e/profile-mini.spec.ts`, `P` = `tests/e2e/profile-focus.spec.ts`, `T` = `tests/e2e/profile-temporary.spec.ts`, `R` = `tests/e2e/restart.spec.ts`, `U` = `src/domain/focusTimer.test.ts`, `D` = `tests/qa/profile-database.spec.ts` (`tests/qa/profile-database.config.ts`), `RS` = `tests/qa/focus-run-restart.spec.ts` + `focus-pending-review.spec.ts` (`tests/qa/focus-run-restart.config.ts`).

## FT-01–20

| Case | Integration path | Test path | Class and gap |
|---|---|---|---|
| FT-01 one-tap 25:00 at 320 | Dashboard start | `A`; `P:124` Dashboard starts one blank countdown (QA config, 3 engines × 320/1280) | Real-app spec exists; current run evidence and remaining case details require verification. |
| FT-02 triple click, saved destination, fullscreen | Dashboard, `ProfileTimer` | `A`; `P:124`, `P:107` | Real-app spec exists; current run evidence and remaining case details require verification. |
| FT-03 optional subject, no silent reuse | `FocusSubjectPicker`, `ReviewEditor` | `A`; `P:155`; `FocusSubjectPicker.test.tsx`, `ReviewEditor.test.tsx` | Real-app spec exists; current run evidence and remaining case details require verification. |
| FT-04 preset CRUD, pin, 4th-pin replacement | `PresetManager` | `A`; `P:83` (create, pin, reload, reset); `PresetManager.test.tsx`, `focusPresets.test.ts` | Real-app spec exists; current run evidence and remaining case details require verification. |
| FT-05 Classic estimate 6:10 pm | `focusTimer.ts` | `A`; `U:39` | Real-app spec exists; current run evidence and remaining case details require verification. |
| FT-06 first Pomodoro choice | Focus workspace | `A`; none by title (`P:65` picks Manual) | Real-app spec exists; current run evidence and remaining case details require verification. |
| FT-07 transition change at next boundary | Settings panel | `A`; `U:157` | Real-app spec exists; current run evidence and remaining case details require verification. |
| FT-08 grouped vs separate rounds | `focusBatch.ts`, `ReviewEditor` | `A`; `U:232`; `focusBatch.test.ts` | Real-app spec exists; current run evidence and remaining case details require verification. |
| FT-09 optional unfinished round, break finish | review | `A`; `U:243` | Real-app spec exists; current run evidence and remaining case details require verification. |
| FT-10 rounding table and tails | review | `A`; `U:243` | Real-app spec exists; current run evidence and remaining case details require verification. |
| FT-11 boundaries 0/1/240/241 etc. | `FocusTimingForm` | `A`; `U:39`; `FocusTimingForm.test.tsx` | Real-app spec exists; current run evidence and remaining case details require verification. |
| FT-12 25-hour stopwatch correction | review | `A`; `U:266` | Real-app spec exists; current run evidence and remaining case details require verification. |
| FT-13 two pending reviews after restart | profile timer, History | `A`; `RS` (Chromium restart), `R:154`, `D:39`; `P:176` ("1 pending review") | Real-app spec exists; current run evidence and remaining case details require verification. |
| FT-14 inline recovery once, no duplicate draft | `ProfileTimer` | `A`; `R:154`, `RS` | Real-app spec exists; current run evidence and remaining case details require verification. |
| FT-15 pause in A vs Finish in B | `focusTimerStore.ts`, `focusDatabase.ts` | `U:89`; `focus-candidate.qa.ts:49`; `focus-run-spike.qa.ts:44,88` | Real-app race and restart in profile-focus-race.spec.ts. See verification log for engine coverage. |
| FT-16 mini timer actions, dock, narrow focus | mini timer | `A`, `M`; `P:124` (preference only) | Real-app spec exists; current run evidence and remaining case details require verification. |
| FT-17 fullscreen denied, Review in fullscreen | fullscreen | `A`; `P:107` (denied, same paused run, Escape) | Real-app spec exists; current run evidence and remaining case details require verification. |
| FT-18 completion title, sound, no PiP | `focusSound.ts` | `A`; `focusSound.test.ts`, `useTemporaryFocus.test.tsx` | Real-app spec exists; current run evidence and remaining case details require verification. |
| FT-19 mode selector locked during run | Focus workspace | `A`; `FocusWorkspace.test.tsx` (not checked) | Real-app spec exists; current run evidence and remaining case details require verification. |
| FT-20 Clear all lists run and pending | reset | `P:83`, `P:176`; `D:123` | Integrated, partial. Partial-failure report not confirmed. |

## B2-01–13

| Case | Integration path | Test path | Class and gap |
|---|---|---|---|
| B2-01–05 active time, refresh, reopen, background, paused | `ProfileTimer` | `U:53`; `P:7`; `R:154`; `RS` | Integrated on Chromium (restart cases). Background-tab case Missing. Restart cases Chromium-only. |
| B2-06 confirm once | review | `P:7`, `D:39` | Integrated; `D:39` ran 24/24 on 3 engines per ROADMAP-VERIFY. |
| B2-07 missing confidence stays editable | `ReviewEditor` | `ReviewEditor.test.tsx` | Fixture-only. |
| B2-08 1,420 + 25 rejected | `focusBatch.ts` | `U:266` | Fixture-only. App path Missing. |
| B2-09 repeat confirmation, no duplicate | `profileReview` | `D:39` | Integrated, 3 engines. |
| B2-10 23:50 start, completion date | `focusTimer.ts` | `U:78` | Fixture-only. Editable date UI Missing. |
| B2-11 30 s makes no zero-minute entry | review | `U:243` | Fixture-only. |
| B2-12 cancel reset keeps progress | reset | `P:176` is a different case | Missing. |
| B2-13 unconfirmed completion creates nothing | review | `P:49` (stopwatch finishes without credit) | Integrated, partial. |

## V3-01–08

| Case | Integration path | Test path | Class and gap |
|---|---|---|---|
| V3-01 two saves from the same state | `tally.data` writers | `tests/qa/tally-storage-race.spec.ts:73` via `playwright.storage-race.config.ts` (opt-in) | Unrun. No pass in ROADMAP-VERIFY. `roadmap-sprint-study-write-races.md` calls it expected-red on baseline. Goal/theme/exam variants only as fixtures in `tests/qa/*-authority.spec.ts`. |
| V3-02 phase change vs draft vs confirmation | store | `U:89`; `focus-run-spike.qa.ts`; `D:39` | Fixture-only for phase/draft. Real app Missing. |
| V3-03 reset interrupted at each step | reset | `P:176`; `R:139`; `profile-crash.spec.ts` | Related only. Focus-specific per-step interrupt Missing. |
| V3-04 denied reads, quota, no locks, mixed tabs | storage | `T` (quota, consent, retry); `D:74` faults; `focus-candidate.qa.ts:74,87` | Integrated for quota/consent/retry. Disabled locks and old/new tabs Missing. |
| V3-05 sleep across deadlines, 60-minute hide | `focusTimer.ts` | `U:107`; `P:65` | Fixture-only for all modes. Integrated for one Manual case. Hidden-tab return events Missing. |
| V3-06 clock moves back and forward | `focusTimer.ts` | `U:64`; `T:87` (31-minute jump) | Fixture-only. Closed and paused app cases Missing. |
| V3-07 zone change and DST | `focusTimer.ts` | `U:78,184` | Fixture-only. Browser zone/DST Missing. |
| V3-08 320 px, themes, keyboard, motion, fullscreen | UI | QA config viewports 320/1280; `P:107` | Partial. No axe in `P` or `T`. Both themes, mini timer, return path Missing. |

## S0–S9

| Stage | Plan owner | Existing path | Class and gap |
|---|---|---|---|
| S0 lock freshness | Sol | `tests/e2e/focus-lock-spike.qa.ts`, `focus-idb-spike.qa.ts`, `focus-peek-spike.qa.ts`, `focus-run-spike.qa.ts`; opt-in `TALLY_S0_SPIKE=1` with `playwright.qa.config.ts`; record in `roadmap-sprint-focus-storage-evidence.md` | Run once on Debian, Node 24.24.0, against `24e5a4f`. Web Locks plus localStorage: Chromium 20/20, Firefox 0/20, WebKit 0/20. IndexedDB fallback 21/21 per engine. Not rerun on the current tree. The 1.4, malformed and reset-marker byte-preservation cases are guard unit tests (23 pass), not browser suspended-tab cases (NOT RUN). |
| S1 storage | Sol, Opus gate | `focusDatabase.ts`, `focusWriterGate.ts`, `focusTimerStore.ts`, `profileFocus.ts`; `focusDatabaseDeadline.test.ts`, `focusDatabasePeek.test.ts`, `focusWriterGate.test.ts`, `D` | Integrated for confirm races and faults. Opus gate review Missing. |
| S2 timer engine | Sol | `focusTimer.ts`, `focusRunValidation.ts`; `U` | Fixture-only. |
| S3 review and pending | Sonnet | `ReviewEditor`, `focusBatch.ts`, `profileReview` | Integrated via `P:7`, `D:39`. FT-10 cases Missing. |
| S4 Focus page | Sonnet | `FocusWorkspace.tsx`, `FocusTimingForm.tsx`, `PresetManager` | Integrated for modes and presets. FT specs now cover first-visit choice, stepper and selector lock; current run evidence remains to be recorded. |
| S5 mini timer, fullscreen, sound | Sonnet | `ProfileTimer.tsx`, `focusSound.ts` | Partial. See FT-16–18. |
| S6 navigation, Dashboard, reset | Sonnet | `Dashboard.tsx`, `P:124`, `P:176` | Integrated, partial. |
| S7 fixtures and specs | Hydrogen | `P`, `T`, `RS`, `D`, `focus-*.qa.ts` | Dedicated FT specs now exist (`A`, `M`); V3 coverage remains incomplete. `restart.spec.ts` and `tests/qa/*` fall outside the QA config. |
| S8 QA IDs, 7B, changelog | Terra | `scripts/check-qa-ids.mjs`, `docs/planning/ROADMAP-*.md` | Not inspected. The plan's 229 to 249 update is not evidenced here. |
| S9 final audit | Opus | none | Unrun. |

## Stale or conflicting records

- `roadmap-sprint-focus-storage-evidence.md` records historical S0 results at `24e5a4f`; the current tree has not been rerun. F-021 and the T3 handoff retain the current S0 gate as NOT RUN; the historical result does not close it.
- `focus-candidate.qa.ts:74` and `focus-shell.qa.ts:42` assert that the normal App exposes no Focus route. ROADMAP-FOCUS now says the selected profile has one. Those candidate/shell configs (`playwright.focus-*.config.ts`) may be stale, and no run is recorded.
- `playwright.qa.config.ts` is modified in the working tree and was not re-read for this file beyond its `testMatch`.

## Next evidence needed

1. Review and run the real-app FT specs on the current revision, and map remaining B2/V3 cases to evidence.
2. Add `restart.spec.ts` and `tests/qa/focus-*` to a documented run list for Firefox and WebKit.
3. Run the opt-in V3-01 and S0 specs on the current tree and record SHA, engine versions and counts.
