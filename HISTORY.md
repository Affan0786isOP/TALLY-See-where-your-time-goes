# Tally version history

## v1.5.5-history-offline-fixes (candidate)

Based on the v1.5.4 SEO + production-indexability review candidate at `6c1a16c`, without changing the release gate. The earlier v1.5.4 GitHub browser run reported four 320px History Edit failures and one offline profile failure; local study saving completed in the latter, but deferred avatar assets attempted requests. Source review identified the pressed-state filter creating a containing block for the stretched mobile Edit target and the unconditional optional avatar import. This candidate substitutes ordinary colour feedback on mobile Edit and waits for connectivity before mounting the optional lazy avatar. Existing local storage, private hash routes, competition requirements and noindex preview behavior are unchanged.

Regression tests are in `tests/e2e/edit.spec.ts`, `tests/e2e/profile-offline.spec.ts` and `tests/e2e/seo.spec.ts`. The compatibility fixture preserves schema-one local records and existing bookmark hashes; it is not a replay of a previous deployed build. First hosted verification passed lint, type checking, 1,307 unit/component tests and both builds but caught the initial JS budget at 100.08/100 KiB before browser checks. The unchanged decorative exam SVG is now shared in the existing inline HTML definitions to retain its appearance and offline availability without a network request or additional JavaScript. Follow-up hosted verification passed the 99.84 KiB JS budget and opted-in indexing checks (16/16). The cross-browser run exposed an additional cold dashboard artwork request and a Help keyboard-navigation test that does not wait for the destination panel to mount. Dashboard decorative art now uses the same inline definitions without extra requests, with populated and empty cold-offline regression cases. Help coverage now checks the destination heading, closed panel and keyboard focus before pressing Enter, retaining all existing walkthrough, FAQ, accessibility and record-integrity assertions. All final gates remain pending. A pull-request-only standard-runner workflow executes the documented six cross-browser projects and separately verifies the opted-in local indexing build; the default CI remains unchanged. Fictional-data screenshots of desktop/phone Edit and the offline Lumi fallback are attached to the existing browser report. No production promotion, indexing requests or new dependency.

Owner approved additional browser remediation after exact Chromium and Firefox/WebKit evidence. This pass waits for verified connected dashboard/optional asset readiness before deliberate reloads, models boot-time Undo expiration from a separate blank document, and preserves strict request/error and storage assertions. Explicit timer Resume/Start phase gestures retry previously opted-in audio activation; test observes native oscillator instance calls. Accessibility audits retain all WCAG tags and verify actual keyboard focus is not obstructed. Focused native verification showed Firefox keyboard/accessibility passed; WebKit 320px root overflow (384px) was traced to the native file input width347px within its 246px container. Clamp only that control's inline size, retaining the native picker. Firefox native context construction succeeded, remained suspended, and four genuine resume promises did not resolve; no oscillators were created. Provide a real OS audio output sink on headless Firefox runners (Ubuntu's PulseAudio package / native null sink), without autoplay bypass or mocks; require the same actual native scheduling assertion. WebKit focused cases passed after the file-picker clamp. Full validation identified one last-session History deletion request cancellation for journal SVG during immediate deliberate refresh. Move the unchanged decorative History journal into existing inline definitions, retain actual deletion/reload assertion and add cold-offline deletion with rendered art, strict zero requests and saved record persistence. Focused and baseline-only diagnostic jobs have completed and are preserved in Actions history; remove their PR-specific definitions while retaining mandatory six native candidate projects, real Firefox audio output, existing standard CI and opt-in SEO checks. WebKit both widths and Firefox phone passed the complete candidate QA. Firefox desktop had one transient FT-15 two-tab race test missing the losing status; hold the actual native candidate-store transaction without modifying data until both real UI commands queue write transactions, then release. Keep exact one-revision/receipt/losing status/recovery checks. Both standard Node jobs passed on the prior candidate; 1,307 unit/component tests, 946 full browser passes and six skips. Full final exact-head verification pending.

## v1.5.4-technical-seo (candidate)

Based on v1.5.3 at `83b7313`. Commit `3533214` renders Home and About at build time, adds search and sharing metadata, and preserves existing hash links. It also adds crawler files, a custom 404 page, cache rules and browser tests for the public routes. Study records stay in the browser.

Local Lighthouse scored 100 for SEO on both public pages on mobile and desktop. The Chromium suite had 894 passes, 44 failures and six skips. Single-worker comparisons reproduced the five remaining failures on both the base and the candidate, covering phone editing and offline profile use. Production routing and headers still need verification after deployment.

## v1.5.3-keyboard-and-mobile (candidate)

Based on v1.5.2 at `1852f1f`. The keyboard and mobile patch adds a skip control, walkthrough arrow navigation, focus recovery after rotating a phone, and Ctrl+Enter or ⌘+Enter in session, goal and exam editors. These shortcuts reuse form validation and pending-save guards. Short viewports get a smaller Lumi launcher and an in-flow mini timer. The layout respects safe areas, keeps pinch zoom and accounts for both resizing and overlay keyboards. [Local screenshots](docs/assets/screenshots/README.md#v153-keyboard-and-mobile-candidate) cover the skip control, dark session form, landscape dock and Lumi.

Regression commits `5ef11b4` and `5341f7f` precede the implementation at `f09024b`. The original seven phone cases and the new Focus composition test reproduced issues on the base. Cross-engine runs exposed initial focus on Home in Firefox, unsupported viewport metadata in WebKit and WebGL availability without a usable context. These were addressed in the app. Shared SVG shapes and a separate History image keep the initial script within budget. No dependency, study-data format or production change.

Verification on 21 December 2026 used Node 24.18.0 on Linux. Clean `npm ci` and `npm run check` passed, including 1,307 tests in 116 files, lint, TypeScript, the production build, QA mappings and fonts. Initial gzip sizes were 99.81/100 KiB JavaScript, 14.51/20 KiB CSS and 91.97/100 KiB fonts.

The targeted Playwright QA matrix passed 54/54 cases across Chromium, Firefox and WebKit at configured widths of 320 and 1280 pixels. Several scenarios resize within the test. Run `npx playwright test -c playwright.qa.config.ts keyboard-mobile --workers=2 --timeout=60000` to repeat them. The first seven cases passed 42/42 on a stable build and the two extra editor and visual-viewport cases passed 12/12. Earlier runs included a missing asset during a concurrent rebuild and a Firefox timeout waiting for the sample profile. The repeat used an unchanged build, two workers and the same profile assertion.

## v1.5.2-lumi-avatar-launcher (candidate)

Based on main at f012dd7 and tag v1.5.1. The floating launcher uses the existing Visi Visitor in face framing, with a still pose when the panel is open. A visible Lumi label remains available while the avatar loads or if graphics are unavailable. The avatar is lazy-loaded, follows the system's reduced-motion preference and is released when its tab is hidden. No new runtime dependency, study-data change or deployment. [Candidate screenshots](docs/assets/screenshots/v1.5.2/).

Verification on Node 24.24.0, Linux: `npm run check` passed (1,306 tests, lint, typecheck, build, budgets, QA IDs and fonts). The initial JS budget is 99.99 / 100 KiB gzip; Visi remains in a separately loaded approximately 37 KiB gzip chunk. The four launcher browser cases and four Focus mini-timer cases passed using Chromium at 1280 and 320 pixels. The initial system Chromium executable was missing; reran with temporary @sparticuz/chromium 158.0.1. A desktop dock assertion was narrowed to mobile, where the dock is actually at the bottom. Full browser and separate cross-browser release suites are still outstanding.


Scrollbar follow-up on the same branch: the coach overflow remains scrollable but does not draw its scrollbar; other scrolling regions use the paper-and-pencil theme's thin scrollbar. Forced colours retain native controls. Desktop sticky Focus controls now share the navigation clearance so the Start focus target cannot be hidden beneath the sticky header. The judge-facing README uses the current avatar and scrollbar screenshots.

Verification on contributor-pinned Node 24.18.0 and Linux: clean npm install and final `npm run check` passed (1,306/1,306 tests; all build, lint, type, budget, QA and font checks; initial JS 100.00 / 100 KiB gzip rounded, CSS 13.93 / 20 KiB and fonts 91.97 / 100 KiB). A time-bounded full Chromium run before the clearance correction (910 scheduled, 240s) passed 264, failed 2 selected-profile backup accessibility checks, skipped 5 and did not run 639. The two errors identified the partially obscured Start focus button; the final branch reproduced both, the pre-scrollbar avatar candidate reproduced one, and the base main passed both. The separate broad browser matrix before the correction (1,296 scheduled, 150s) passed 93 and did not run 1,203. Neither broad suite completed; no claim of full regression certification. The targeted final Chromium run passed 20/20 launcher, scrollbar, Focus mini-timer and backup-accessibility cases at the two configured widths, including the corrected desktop cases. The additional desktop sticky-navigation regression passed (mobile intentionally skipped). The final cross-engine suite passed 15/15 executed cases (12 scrollbar cases and 3 desktop sticky-timer cases; 3 intentional mobile skips). Firefox headless forces scrollbar width to none, so the test inspects active author width declarations in Firefox and verifies actual scrolling and theme colour in the running browser. No physical-device or production test, no deploy.

## v1.5.1-fix-weekly-alert (candidate)

Based on main at 72875cd. The F5 and F6 tests now expect a visible sentence for the weekly shortfall. The goal card uses the existing reminder calculation, with the polite announcement still reserved for changes. No storage migration or deployment is involved.

## v1.5.0-paper-and-red-pencil (candidate)

Re-theme to the approved paper and red pencil palette through semantic tokens, refresh the Dashboard cards and empty state, and move Lumi to a floating launcher. Design record: [v1.5.0 paper and red pencil](docs/planning/v1.5.0-paper-and-red-pencil.md). Base: v1.4.1 on `main`.

## v1.4.1-competition-readiness (candidate)

Correct judge-facing README, screenshots and instructions; reconcile the npm inventory and Lumi disclosures; verify the integrated source and record outstanding release gates. Base: d354711 (PR #29). Draft PR #30; full Chromium run and subsequent targeted corrections are recorded in the readiness report. Normal-motion Chromium theme and full cross-browser gates remain open.

## Lumi · Merged, PR #29

Local dashboard-based coaching, optional MiniLM question matching and Visi avatar integration. No hosted generative API required.


## v1.4.0-roadmap-completion (merged, PR #28)

The branch carries forward the v1.3.1 navigation fix. The selected profile supports appearance reset, configurable revision reminders and matching exam details for verified study records.

Restore now reports session validation errors before replacement and checks that Undo can preserve pending reviews.

Pomodoro changes can take effect next cycle or at the next eligible focus round. The selected profile keeps timing preferences and pinned routines through JSON backup, restore and Undo.

New separate copies stay unavailable to ordinary readers until the source and staged records pass verification. An interrupted copy can be reviewed again if the original still matches.

Progress now hides derived summaries when the profile cannot be verified and keeps unsaved choices available for review. Reset lists the affected planning and progress records.

Selected profiles now retain links between confirmed Focus runs and History during backup, restore and Undo. Pomodoro settings persist with the timer.

Development continues from the v1.3.0 tag on one owner-authorized branch. [The roadmap ledger](docs/planning/ROADMAP-PROGRESS.md) tracks the outstanding work through v1.9 and separate v2 exploration. The first storage change protects discovery and explicit copy in the IndexedDB candidate.

- `e1aa2b0` introduced reports, study plans, personal preferences and optional progress modules. Integration uses the selected profile transaction and includes saved choices in backup and Undo.
- The study workspace adds optional onboarding and searchable local help.
- The separate profile adds restore and Undo in one IndexedDB transaction per action. The original local profile stays separate.
- `8802e61` established the roadmap audit and verification ledger.
- `fee1c29` prevented profile discovery from creating a database or overwriting unknown rows.
- `4f717fa` verifies the full snapshot before an experimental editor reports a successful write.
- `a50359a` derives Study changes and Focus transitions inside one transaction.
- `73afdc2` checks the original source and verifies the new profile before any switch.
- `2003e95` verified interrupted writes and lost acknowledgements on three browser engines.
- `ddb8964` added a profile chooser and guarded Study actions.
- `2eaf363` added a read-only rescue option for damaged profiles and tested recovery around reset.
- `9ac58c5` added strict durability requests and full Chromium process crash coverage.
- `92f43d3` added transaction support for pending Focus review confirmation.
- `e7dd335` connected Focus and the review editor to selected profiles.
- `e985f62` verified full Chromium timer recovery and preserved the recovered round label.
- `8c0f312` added stored Focus presets, pin replacement and browser fullscreen with fallback.
- `5c8deee` added explicit storage for incomplete review edits in the separate profile.
- `8929aa8` added a Dashboard countdown, browser tab status, completion sound and subject suggestions.
- `29cee2e` added explicit temporary timer consent after a confirmed storage abort.
- `ab1ec91` bound the selected profile reset to the revision and counts shown at confirmation.
- `e9cf5a5` fixed rescue downloads after a profile mutation.
- `6e5e31d` connected separate-profile JSON download to verified database snapshots.
- Added device-local backup dates, reminder controls and a best-effort persistent storage request.

The first twelve versions were reconstructed from earlier development work. The PR dates record the migration. The original development and integration branches were removed after the migration. Each version identifies its source revision in the [changelog](CHANGELOG.md). Follow the [Git workflow](CONTRIBUTING.md) for new versions.

Earlier development took place in a private repository; the repository is now public. Passing a milestone does not authorize deployment or publication.

The Dashboard source at c6ed3de contains two milestones. Version 0.6.0 includes weekly goals and their regression tests. Version 0.7.0 restores the subject charts, confidence rankings and their test cases.

## v1.4.0-dashboard-redesign · Merged, PR #27

- `v1.4.0-dashboard-redesign: guide the first session and reveal relevant insights` changes Dashboard presentation and keyboard focus.
- `v1.4.0-dashboard-redesign: verify progressive dashboard states and data controls` covers the first save, a quiet week, comparisons and recovery.
- `v1.4.0-dashboard-redesign: reopen data controls for reset accessibility checks` follows the new collapsed panel after sample load.
- `v1.4.0-dashboard-redesign: document the unreleased dashboard candidate` adds fictional captures and updates the walkthrough.

## v1.3.1-fix-navigation · 20 December 2026

- `v1.3.1-fix-navigation: unify public and study navigation` updates the shared header and drawer with cross-page browser coverage.
- `v1.3.1-fix-navigation: prepare the 1.3.1 release` aligns the package, lockfile, README and release records.

## v1.3.0-roadmap-sprint · 19 December 2026

One private review branch from the [v1.2.1 source baseline](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/tree/24e5a4f3eef8b551018aec0ab643b629047e5dfb). [All work commits](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/compare/24e5a4f3eef8b551018aec0ab643b629047e5dfb...v1.3.0-roadmap-sprint) · [Roadmap checkpoint](docs/planning/roadmap-sprint-checkpoint.md) · [Verification and decisions](docs/planning/roadmap-sprint-review.md). The version covers enabled features only. The [evening ledger](docs/planning/roadmap-sprint-evening-wave.md) distinguishes isolated experiments from changes available in the app. Earlier work subjects were retained as recorded; from [`43bdaeb`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/43bdaeba09df384e451e045837a1579b14c056d6), new work commits use the exact branch-name prefix from [CONTRIBUTING](CONTRIBUTING.md).

| Work commits | Outcome |
| --- | --- |
| [Evening continuation](docs/planning/roadmap-sprint-evening-wave.md) | Add verified daily activity, scoped rescue downloads and accessibility corrections; retain Focus and atomic storage as tested candidates, not a release. |
| [`fb1978b`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/fb1978b3ddd5730e0662fbeaf9f68bc000daad4f) · [`8060c01`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/8060c0162fc8b99d2eb78d1606c860e1a2481d60) | Fix keyboard focus entering Study tools and verify the final runtime locally; no merge or release. |
| [`cbcbc67`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/cbcbc672a0dce297d5a17f44050b343d21368cdd) · [`55c6db3`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/55c6db3e05048d7658e137b44f84f1e7fe021cc2) | Isolated guarded study entry and backup reminder eligibility; neither is a default write or scheduled action. |
| [`b17e079`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/b17e0791e88f7022eb929e0735b66ed1c891ce43) | Keep CSV and revision announcements distinct. The [CSV implementation evidence](docs/planning/roadmap-sprint-csv-stale-guard.md) explains its read-only stale-tab checks. |
| [`a18a096`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/a18a0964cad1168a429456064cf1f3375eb01a9e) · [`4eea19c`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/4eea19cd99b2b4f08625b4d6af1be43c98888422) | Temporary Focus navigation and exact fictional snapshot copy, never default migration. |
| [`41b6f74`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/41b6f74c255b382e23eb17a552ec2f621285b0c1) · [`cd91427`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/cd91427bd3c55ada0c1d67c1adac0f14e88b5cdc) | Standalone weekly comparison and private return-after-gap proof only. |
| [`9209cc4`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/9209cc4a61015a9e9fc7161eeb627582741cac69) | A manual revision shortcut prefills only the subject. |
| [`88c3d99`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/88c3d99fa82d39f241387f4c0aadf79833f3480a) · [`db29652`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/db296529c9fe815e59257445b794fe94748bccf5) · [`3a397a2`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/3a397a25389273917a6fa2c691bbbc3922f59f4c) | Exam validation focus timing, bounded offline proof, explicit fictional copy retry after abort. |
| [`86bbb70`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/86bbb7079ece51050ebb4dd8cd33d41c764498fe) · [`2ed1a6c`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/2ed1a6c926da5d65ecb6d329a920a931b1323985) · [`4acf4d5`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/4acf4d5779a9b2140b29f6669bba0f6b1fd3e8bf) · [`0fba19d`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/0fba19d34a742844a241866d2398d8b6a9730bce) | History benchmark and trace; keep the original glyph and defer offscreen layout. |
| [`bb84a0a`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/bb84a0a8aeb9a9ee47f2ac5ccfb2ea5faaad9e7e) · [`77c5e7d`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/77c5e7db3466cf18bd8bc68d5e8d9c92143520a9) · [`e21ce35`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/e21ce351ea1d5458f8955696a20a63f0b17ae9e8) | Enlarged-text header reflow in Session and Exam; exact final Chromium replay, 531 passed and five expected skips. |
| [`49ee878`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/49ee8786cbeeb5739101b62f19f93876bc641460) | Map the six required features to reviewer steps and test evidence; catch up project ledgers. |
| [`43bdaeb`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/43bdaeba09df384e451e045837a1579b14c056d6) | Download and reparse synthetic JSON in an opt-in fixture; not a real backup file or new app action. |
| [`480eaf8`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/480eaf811e1f6ed992b5438c4aab7be5607a1c49) | Add matched mobile-width screenshot evidence for the fictional Science transition. |
| [`f6b4184`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/f6b418470202b03dfcb519bda48f0c12bc056310) | Record the verified one-profile judge walkthrough on desktop and mobile emulation. |
| [`285e812`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/285e8125950941a67c3d5522c1d7dbe0e53daa9e) | Reproduce the build and checks with the contributor-pinned toolchain and a fresh cached dependency install. |
| [`0bcef79`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/0bcef79f8c797eea210cd51811c3abc0f45eb4ee) | Draft a 2:45, unrecorded IAIB shot plan based on the verified walkthrough. |
| [`9dbb40a`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/9dbb40ad09e70afffaddde2bc3a7b05c106e3507) | Label Dashboard and History results that use only recovered sessions, keeping the underlying records and guards unchanged. |
| [`0dded38`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/0dded38d70d5bb90b320cbb2b0a04dde492947d9) | Add a screen-reader description to the confidence group and confirm the exact pinned replay. |
| [`8ca70f1`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/8ca70f1e309dadd75a4d8be33690016d0a879162) | Put a locally verified F5 goal save in the unrecorded 2:45 draft. |
| [`3a287ec`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/3a287ec37196fc35a71f6b337fcf2f2cdc90719f) | Verify a running fictional Focus countdown through full browser close and reopen. |
| [`6acb9db`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/6acb9db9593bedabf138db00ee2d2252b1dfe36d) | Verify one pending Focus review in an isolated restart fixture without a History write. |
| [`0bb836f`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/0bb836f65fd4ac4d9fcc07f843d0ef4ceaf4be60) | Document current milestone status and open gates without calling the release complete. |

## v1.2 integration

[Home and About #18](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/18) and [About redesign #20](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/20) merged in order into `v1.2-integration`. [PR #19](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/19) merged the series into main at `bc9ffb6` on 19 December 2026. The branch history preserves both milestones.

## v1.2.1-about-page (unreleased)

The [About review](docs/planning/v1.2.1-about-page.md) records verification and links to the screenshots. The branch starts at integration commit e11524c.

| Commit | Work |
| --- | --- |
| fc322e4 | Plan a continuous About page with four student questions. |
| 4e28f96 | Compare equal study times and different confidence ratings. |
| d8c5fd1 | Show why a new Science session clears the reminder. |
| 1f8fb4b | Calculate the rolling goal before and after Motion. |
| bb540aa | Group browser storage guidance, creator links and Open TALLY. |
| 3d63d16 | Cover the worked examples, opening layout and keyboard order. |

## v1.2.0-home-and-about (unreleased)

The [working plan](docs/planning/v1.2.0-home-and-about.md) and [review handoff](docs/planning/v1.2.0-handoff.md) track the public pages. The approved opening, shared navbar and seven-day review are at 1b841e3, 7c348e0 and 9016d93 with subsequent refinements included in the baseline.

| Commit | Work |
| --- | --- |
| da495f8 | Shared theme roles, study illustrations, initial theme paint and navigation locks |
| 6d58ca7 | Home story, About, shared footer, entry and recovery safeguards |
| d801ec0 | Public journeys, drawer-aware browser checks and cross-browser test selection |
| ed80ee4 | Twenty local production screenshots with fictional records |
| 6f27003 | Minimum 44px footer links, regression coverage and refreshed captures |
| f89c27a | Shorter Home opening, browser privacy note and regression tests for the transition to the weekly review |
| 3cca734 | Science reminder and session transition, compact phone goal and readable weekday labels at enlarged text sizes |
| 68033a4 | Combined Science session, progress and revision result with responsive reading order and enlarged-text coverage |
| ab6fe6a | Responsive Home overview of History, Study streak and Exams with layout and storage checks |
| e1c94f3 | Compact Home closing, site-data warning, enlarged footer spacing fix and Open TALLY interaction contrast |
| f15db80 | Refresh the Home gallery and record phase 5 verification |

Affan approved Home and About at f15db80 for integration on 19 December 2026. [PR #18](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/18) tracks version preparation and local checks. [PR #19](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/19) tracks the full series. Publication and tags wait for final verification on main.

## Source records

The former main commit is preserved by the tag `legacy/v0.7.0`. The original v0.1.0 through v0.7.0 tags are under legacy/. The [source handoff](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/blob/bff7ff43a689f7153cad7db89dc7154fdc40cc7d/AI_CHAT.md) and [QA record](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/blob/bff7ff43a689f7153cad7db89dc7154fdc40cc7d/docs/stage-notes/stage-12.md) retain the earlier development timeline. Version branches were prepared in sequence and integrated with merge commits. The owner excluded GitHub Actions from the migration decision after both jobs on PR #3 stopped before their first step. Local results are recorded in the pull requests.

## v1.1.2-project-updates

Work started from v1.1.1 at `fd8e090`.

- [`244a06a`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/244a06a5d389ed58b1807a617723bf82f5ede8d1) Index all 88 commits through v1.1.1, including the 14 release merges.
- [`10e3e9a`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/10e3e9a01caf624069dff194872b8b71a1e1b70a) Remove the extra sun and moon rotation after the theme reveal.
- [`011f8b8`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/011f8b8f70914d14902a3934e79430ff285a785f) Keep the header and tabs together on scroll and test the compact state, dock position and theme animation.
- [`d3647b3`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/d3647b315ce683608b740c35157e134663a00101) Smooth the width, tint and blur changes when the navbar shrinks or expands.
- [`855eb6c`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/855eb6c062f5d45e40b78c7ebe3ed5e98edadef4) Add seven project rules and twelve skill collections under [`.agent`](.agent/README.md).
- [`06ff674`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/06ff6741d197e5e0eebb1d12b3b8459126e3a6d9) Refresh the project documentation and index the agent collections.

## Commit history through v1.1.1

Each release lists its version branch, merged pull request and tagged merge commit. Work commits appear in branch order. The setup and Git workflow changes landed outside the version branches.

### v1.1.1-theme-toggle-fix

[PR #16](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/16) merged as [`fd8e090`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/fd8e090b625092828da3db16db36729c20ceb623) and tagged `v1.1.1`.

- [`57f26ce`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/57f26ce8261443d07e10e90145076eddc791688f) Remove the separate system button and apply the new palette inside the view transition so the circular reveal captures both themes.
- [`ffc1aae`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/ffc1aae8bdd80d51359c975e9d29792fe7b156e5) Test both reveal directions, click and tap coordinates, device defaults, saved choices and reduced motion.
- [`79faaab`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/79faaab81f784c24a7183e41783d7802e7f1e410) Update the package and lockfile to 1.1.1 and document the theme changes in the README and changelog.

### v1.1.0-interface-redesign

[PR #15](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/15) merged as [`3cadd1c`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/3cadd1c0555ff911bc6aba0f2ebac50b48094b03) and tagged `v1.1.0`.

- [`1adf3db`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/1adf3db33179b53207a413b9a47c5687f29cf51b) Redesign navigation, weekly goal progress and subject charts with deep green and warm paper colors.
- [`24eeaa0`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/24eeaa01c8e5c466545a5ba963f482416eb00462) Check that navigation and Add session stay clear of one another on phones and wider screens.
- [`d10f21c`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/d10f21cdca5950f1a215801cbc6849c4ecbe1af7) Carry the Dashboard palette into History, Study tools and dialogs.
- [`04e7d3a`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/04e7d3a8883ea32e565ef53ab9ecf8072ed031d8) Check that the filled session form fits a laptop screen.
- [`3add321`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/3add321f8a046f3620410cb7ebd62cce57706a39) Refresh the desktop and mobile gallery in both themes.
- [`4d7dff4`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/4d7dff4a378a698b51a5e07778b3465551cdf1bf) Finalize release notes and package versions.

### Git workflow after v1.0.0

- [`dcc23a9`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/dcc23a9eb58c6572839bc0a112d9e707f67a8b42) Explain version names, pull requests and merge tags in the contributor guide.

### v1.0.0-production-release

[PR #14](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/14) merged as [`e3efe6d`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/e3efe6d47ae45539e5d95662c622ba23301dc5b3) and tagged `v1.0.0`.

- [`e72f3cd`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/e72f3cd5f18e512b0cd0cbc7c41950933e27978e) Include the desktop and mobile feature gallery.
- [`8de0ce0`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/8de0ce05072a5b8e1a58af8b9c807bf466f176cf) Include dependency and tool disclosures with source references.
- [`b9d90ed`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/b9d90edea9da7c6a32c17facf6ff108684965a33) Document setup, study calculations and contributor checks.
- [`d8d0642`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/d8d0642bf32210f89e385165214c39816aad0a25) Record version 1.0.0 and migration provenance.
- [`192d0cc`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/192d0cc120b5727f98e8e53dc6e1f0f956c3f9b9) Use the TALLY tagline and renamed repository links.

### v0.11.0-quality-assurance

[PR #13](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/13) merged as [`61b0cd2`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/61b0cd224e5718398b2ea96a18fc460ba7a4c1c5) and tagged `v0.11.0`.

- [`299edc5`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/299edc55883267cadb1e9b9fb22b7a0d32dbce09) Defer locale work for simple keys and percentages.
- [`9476b60`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/9476b60c2628d36c95a372dc4a462a228749710f) Render daily rows only on demand.
- [`1c22c45`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/1c22c458b1343f4cd5cbf48e6bfe694bbd05ca2c) Check ordering, formatting and disclosure behavior.
- [`cd43c33`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/cd43c33b96c8fe7227434e5c010484bd93cec4c0) Verify the keyboard rehearsal and browser matrix.
- [`7c4694f`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/7c4694fd17fedc317e68e4f2e70e786ba0a836bc) Record version 0.11.0 and its source milestone.

### v0.10.0-user-experience

[PR #12](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/12) merged as [`96b659e`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/96b659eba2ee2c86bcb68900d26d9c835966da82) and tagged `v0.10.0`.

- [`da8f3b7`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/da8f3b7ef415992ade3fa1bfc90f9b4088e112ad) Restore focus after leaving dialogs.
- [`dcec479`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/dcec479348d2b646277f2fabaae419f9ba19034a) Correct keyboard navigation and exit handling.
- [`36cb83b`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/36cb83b6f7c07f718462f1f957784d1b6dbbf530) Exercise dialog and exam exits across browsers.
- [`dadd8d2`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/dadd8d2eecfdb07c50bbfa42b1c6d17bd3cba279) Record version 0.10.0 and its source milestone.

### v0.9.0-study-tools

[PR #11](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/11) merged as [`769e8af`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/769e8af448f5468baf9d89463beed3709d82e02a) and tagged `v0.9.0`.

- [`7024613`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/70246130a3657e554c836783ceed1c9b1a415579) Validate exams, sample records and study streaks.
- [`5afe421`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/5afe4215efc04ba57742df5beb075459fa026153) Integrate first open, reset and study tools.
- [`9d1cf69`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/9d1cf699c1ddf7b3c55e6b4972fc456f4e6d44db) Cover recovery and exam lifecycle behavior.
- [`e1a6846`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/e1a68461c120d53a4f0066c2db6b40c43608e9d7) Exercise core journeys and study tools.
- [`5f2a297`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/5f2a29722505ae04d080b7f5ab4444d3b8b24452) Record version 0.9.0 and its source milestone.

### v0.8.0-smart-reminders

[PR #10](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/10) merged as [`64b53f5`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/64b53f5403c33477be8820438373440e62d190a3) and tagged `v0.8.0`.

- [`26e5913`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/26e59133558c1fde5d7b71ba592d7eedf8b8707d) Derive revision and goal reminders.
- [`15ecd4d`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/15ecd4d1bdda54195d6268c2d964ab5de8630b68) Show current reminders on Dashboard.
- [`12091e1`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/12091e121d909c936c0a6c41b3ee0f289f843d9c) Test calendar changes and feedback.
- [`c5c7399`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/c5c7399018d4617858e6c70c64d0a45655a8133c) Verify reminders across midnight and resume.
- [`88091e9`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/88091e98bec201794e3e3eccbf2095678b4a9d98) Record version 0.8.0 and its source milestone.

### v0.7.0-study-insights

[PR #9](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/9) merged as [`700c004`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/700c004743de81c8d865cc9c0f0fba1159d825cf) and tagged `v0.7.0`.

- [`88dce7b`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/88dce7bd3e8d6a046acf3fc432ac63f58e96fe85) Rank subjects and break down daily minutes.
- [`9ebd69d`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/9ebd69d8872a812ea7819e7dbd33bec37bd37502) Display confidence ties and subject charts.
- [`72b1a0c`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/72b1a0c230827374443c35d7752b5301a9bdcd42) Test ranking and expanded rows.
- [`64c156d`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/64c156dcddc5f2f0ea0b8c8b05f398a12c58540e) Verify analytics journeys at both widths.
- [`776aee9`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/776aee91705119fe720014b7d129b3fea65020b3) Record version 0.7.0 and its source milestone.
- [`cd38adc`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/cd38adc5ef1e40c4983b25915ebd9589abd55591) Include expanded subject rows in accessibility scans.

### v0.6.0-progress-dashboard

[PR #8](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/8) merged as [`63cdd78`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/63cdd789f3062222d32fa6e82df70ac2e297d2eb) and tagged `v0.6.0`.

- [`2f50349`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/2f5034988456fbbef37f1f5587c5bdb55b353531) Compute rolling goal progress.
- [`9986847`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/99868478411b7148448702636ae0d0c3dfa0dc9a) Render weekly totals and goal editing.
- [`39b9349`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/39b93496ddfc40524a877f6de4b7052dfddcbc29) Test goal validation and saves.
- [`9f3a9a7`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/9f3a9a7ece065009eb980e95dcdb5ce6eb05b7ce) Check dashboard navigation and fixtures.
- [`399b7ee`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/399b7ee6a792de1d1bf51c8efcbb2897e54020ff) Record version 0.6.0 and its source milestone.
- [`6c3ba7d`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/6c3ba7dd462c722979879ee479884be58a8003b8) Retain weekly goal tests separately from analytics.
- [`a165abd`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/a165abd5db9ea7361d10e93005a76be51f46d999) Audit the goal view before subject disclosures exist.

### v0.5.0-search-and-filters

[PR #7](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/7) merged as [`8e0bd25`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/8e0bd2564b1f10148d3af532a3e73afad8326b91) and tagged `v0.5.0`.

- [`8c3397d`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/8c3397db82b433b697673d9a92834b1581a254c8) Filter by text, subject and date.
- [`d7d9abe`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/d7d9abeecca9a685f97f2d374959b0386816d67f) Connect the History filter controls.
- [`5284ab1`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/5284ab14190f2b0b9cc3954717ffcf9a82d1ae5c) Test filters beside session edits.
- [`73bbae9`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/73bbae9b0070593512ad09652be54d1c9a2bade6) Exercise filter changes and cancellation.
- [`c8be63f`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/c8be63fdff96d7fc113a6ca8e32a260b57ac5539) Record version 0.5.0 and its source milestone.

### v0.4.0-session-management

[PR #6](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/6) merged as [`171b7b6`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/171b7b6831225bc30988b0498e2e5ee240444c51) and tagged `v0.4.0`.

- [`717a67a`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/717a67ad04503f44f6d91a61cb84594fa8d0b489) Group history and persist corrections.
- [`d30ef85`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/d30ef8564560df999e1d94858bcc7e137757fd44) Connect history, editing and deletion.
- [`ae3906e`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/ae3906ea0ebc1e9b5449d6c36de69a2322b99f7f) Test correction limits and record identity.
- [`f0f51a9`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/f0f51a9dfba0b8125526ff69e3e6b07879d07fc9) Verify edits and restart persistence.
- [`ca8edfb`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/ca8edfb26a3f7bb5cc3f2296532049224a2296fa) Record version 0.4.0 and its source milestone.

### v0.3.0-study-logging

[PR #5](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/5) merged as [`09330a1`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/09330a19e71cb484fa3836c1cfeb1e6aaf01559c) and tagged `v0.3.0`.

- [`4cc6ab2`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/4cc6ab229c7281e803ea855c099560749e86291f) Validate session drafts and calculate weekly projections.
- [`6902d0f`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/6902d0fe3ec08865f20b6109e244e21934c7e49f) Connect the entry form and guarded navigation.
- [`5b91100`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/5b91100e58194c2001c689c2ac6ab7154c3679bf) Test validation and form behavior.
- [`e2b3f1a`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/e2b3f1a166759015c17c19a69e8a9d7007c7479f) Exercise session saves in Chromium.
- [`3b06964`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/3b06964b9455baec82eec69fcad1cf53893b792d) Record version 0.3.0 and its source milestone.

### v0.2.0-application-shell

[PR #4](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/4) merged as [`4eb7455`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/4eb7455592bf5b2e32bcf47e5914df344643eb79) and tagged `v0.2.0`.

- [`df862ff`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/df862ffbcf0ef2e9143d8173476c5c299ba85c09) Connect hash routes, saved preferences and recovery.
- [`2ba7ce4`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/2ba7ce4a1d113f2525b21fbb4197f185a34022c2) Render the application shell and theme controls.
- [`9d33377`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/9d33377a2f2bd85649a3fff5e3f1c21f0e69c7bb) Check shell state and recovery.
- [`c8c15e1`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/c8c15e1fde2f5afee1b6af1c4220b88c0b1e613f) Exercise navigation at both widths.
- [`c26a5d4`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/c26a5d4f3d63a56f374b4f2bde3be28c81e4de91) Record version 0.2.0 and its source milestone.

### v0.1.0-project-foundation

[PR #3](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/3) merged as [`796e12e`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/796e12e5ac84b392a7993ab8c961b40b28955286) and tagged `v0.1.0`.

- [`6026261`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/60262618405a41b29ff1e1392199885c57b466ee) Configure React, TypeScript, Vite and the test runners.
- [`236fda2`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/236fda296e885c7d986658fd3d2446b7fd6b63e1) Validate study records and protect local recovery data.
- [`e33e2f1`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/e33e2f19e57ccd9e4be7b9b59e05925eed5e8dba) Mount the Tally mark with local typography and crash recovery.
- [`b36f752`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/b36f75260f231b1748318d29fa7069ae4687c8eb) Verify budgets, fonts and acceptance IDs on integration PRs.
- [`6fd78fd`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/6fd78fd022b8f01dd1cb57a7cc66e2cdb1745bf6) Document the foundation scope and verification commands.

### Repository setup

- [`333244e`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/333244e2f07560e6b3390eaba8e83a89fbf79e31) Document the migration and preserve source attribution.
- [`aaa2513`](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/commit/aaa2513f10d570e2540962b25ef5f5e46806faf1) Create the original README.
