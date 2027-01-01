# Changelog

## Unreleased — v1.5.5 History and offline fixes

- Restore tapping the body of a History row to open Edit on phones without losing the separate More action, keyboard navigation or touch feedback.
- Keep the optional Lumi avatar from requesting assets while offline. Show the accessible Lumi label until the browser reconnects; keep local study data and the existing lazy-loading split.
- Keep decorative Dashboard and Study tools artwork available offline; preserve the native backup file picker inside narrow cards and enlarged text layouts.
- Retry opted-in Focus audio activation on explicit Resume and Start phase actions; preserve timer accounting, permission controls and safe fallback.
- Extend regression coverage for touch editing, cold and warm offline navigation and saving, Help keyboard access, profile restore/Undo readiness and legacy study data/bookmark compatibility with gated public SEO routes.

## Unreleased — v1.5.4 technical SEO

- Read Home and About before JavaScript loads. Share About at `/about` and keep using existing `#/home` and `#/about` links.
- Give each public page its own title, description and canonical URL. Add link previews, structured data for Home, a sitemap and a custom page for missing links.
- Clarify that three days is the default revision reminder interval and students can change it.

## Unreleased — v1.5.3 keyboard and mobile

- Press Tab to reach **Skip to main content**. Use arrow keys in the Help walkthrough and Ctrl+Enter or ⌘+Enter to save a session, weekly goal or exam.
- Keep focus inside open editors and return it to a visible navigation link when the drawer switches to desktop navigation. Let text composition finish before handling shortcuts.
- Keep the active editor field and Lumi question in view as the phone keyboard opens. On short screens Lumi uses a compact label and the mini timer scrolls with the page.
- Enlarge small Help and Focus controls, keep actions clear of screen cutouts and use touch feedback without sticky hover colours.

## Unreleased — v1.5.2 Lumi avatar launcher

- Replace the Dashboard's blinking-eye Lumi button with the existing animated Visi Visitor avatar, with an accessible Lumi name and a readable fallback when graphics are unavailable. Preserve the coach panel and keep the launcher clear of the mobile Add session dock and Focus mini timer.

- Hide the scrollbar inside Lumi without blocking scroll gestures or keyboard navigation. Use a slim, theme-aware scrollbar elsewhere; retain native scrollbars in forced-colour mode.
- Keep the desktop Focus mini timer below the sticky navigation when scrolling.

## Unreleased — v1.5.1 weekly target alert

- The Dashboard now says how much study time is missing from this week’s target below the progress bar. It updates after logging, editing, deleting or changing the goal. Reached goals and empty weeks keep their existing guidance.

## Unreleased — v1.5.0 paper and red pencil

- Re-theme every page to warm paper, graphite and red pencil in light and dark modes. All colours come from semantic tokens; indigo, lavender and berry are gone. Destructive actions are outlined in a deeper error red so they never read as the brand's filled red.
- Calmer Dashboard: one card style, a solid red weekly goal card, colour-keyed subjects, day tiles for the streak and even spacing. Help sits under the cards in the same shape.
- A friendlier first visit: the empty Dashboard previews what logging fills in and the goal card explains how time counts.
- Lumi now floats in the bottom-right corner and opens its coach in a panel; Escape or Close returns focus to the launcher.
- Match the browser theme colour and first paint to the new canvas, and update the favicon.

## Unreleased — v1.4.1 competition readiness

- Make the root README sufficient for judges: six-feature walkthrough, calculation rules, embedded screenshots, current Lumi privacy and full dependency/tool disclosures.
- Align sample-data button guidance and historical screenshot/version labels.
- Preserve markup-injection regression coverage and document the integrated verification and remaining submission gates.

## v1.4.0 · Lumi (merged, PR #29)

- Local planning and progress suggestions, optional question-to-topic matching with MiniLM and Visi avatar. Only previewed study vocabulary leaves the device on request.


## v1.4.0 · Roadmap completion (merged, PR #28)

- Keep unfinished Focus review edits while closing the panel or moving between study pages. Choose **Keep draft** to retain them after reload.
- Return keyboard focus to the Fullscreen button after exiting Focus fullscreen, including after a Dashboard start.
- Announce the closest matching exam on the revision action and hide it when study data cannot be verified. Show numeric activity dates once.
- Keep the same primary navigation order across public and study pages as in v1.3.1.
- Protect Undo copies from older selected-profile writers until Undo ends.
- Warn when projected restore storage reaches 80% of the browser estimate. Restore remains available if capacity is unknown.
- Identify invalid backup sessions by row without showing private text. Request persistent storage only after recording the first JSON download.
- Refuse a restore if keeping imported reviews would make Undo impossible.
- Pin built-in Pomodoro routines, choose when timing changes apply and discard a pending review without cancelling a different timer. Preserve the displayed pause time on a failed save.
- Refresh the screenshot gallery with both themes, selected-profile tools and original-profile recovery screens.
- Keep unfinished profile copies isolated until a fresh review verifies the same records.
- Refuse a local copy or switch when the original timer key may contain a pending reset.
- Hide private progress summaries when another tab changes the profile. Preserve unsaved choices and close sharing previews when preferences change.
- Restore keyboard focus to the About heading after a slow first load.
- Keep Focus run links with confirmed records across JSON restore and Undo. Check the Undo deadline on every profile launch and show recovery guidance if cleanup fails.
- Save Pomodoro transitions and show estimated finish times in Focus setup.
- Apply saved date and study-time formats to the Dashboard, History actions and period comparisons. Reset appearance without resetting formats or study records.
- Compare weekly and monthly study, explore confidence and simulate goals. Set subject goals and exam plans, adjust revision dates, choose display formats and opt in to private progress summaries in a separate profile.
- Reuse History grouping when filters clear and avoid building rows on inactive pages.
- Follow a five-step walkthrough or search the FAQ from the study workspace. Load Help and About on demand.
- Preview and explicitly replace a separate profile from a local backup. Undo remains available for up to seven days or until the next edit.
- See when the last JSON backup started. Snooze or turn off local backup reminders on Dashboard.
- Back up a separate profile as local JSON after reviewing the contents. Active timers stay on the device.
- Preserve rescue text for damaged profiles whose receipts share a revision record.
- Require a fresh clear-data review if the selected profile changes while the confirmation is open.
- Offer a temporary timer after an aborted start and a fresh check of the saved profile.
- Start a 25-minute countdown from Dashboard. Choose where it opens, search previous subjects and optionally play a local completion sound.
- Keep incomplete Focus reviews across restarts without adding study time to History.
- Save, edit and pin Focus routines in the separate profile. Fullscreen now uses the browser when available and keeps the same timer in expanded view if denied.
- Recovered rounds are identified in review. Unrelated profile edits leave the timer clock anchored.
- The separate local profile now offers Focus from the study navigation. Review a finished timer, edit the proposed entries and explicitly save to History.
- Focus review transactions now reserve the reviewed records and require a separate confirmation to add them to History. The workspace is still under development.
- Separate profile writes now request strict durability from IndexedDB before Tally checks the saved records.
- If a separate profile cannot open, check for a private rescue text copy before switching back. Tally only offers a download for an identifiable record it can encode without losing fields.
- Added regression coverage for interrupted profile writes. A failed save must preserve the last committed timer and cannot duplicate a completed operation.

- Switch themes immediately in WebKit to avoid a crash when navigating during the transition.
- Review a local copy in **Dashboard → Your data → Local profiles**. Choose when to switch and return to the original without merging changes. In the separate profile, session, goal, theme, exam, sample and reset actions use the same IndexedDB transaction checks.

- The experimental profile copy now checks existing Focus storage before and after copying. A changed source or an unknown timer blocks confirmation. Original records stay in place.

- Added a shared profile store under test. A completed Focus timer waits for review and contributes no study time automatically. Reset clears the run and waiting reviews along with study records and rejects commands from older tabs.

- Experimental session, exam, goal and theme editors check the saved records against the submitted change before reporting success. A different edit with the same token cannot confirm a save.

- The experimental Study store leaves an absent database untouched during discovery, receipt lookup and premature writes. It rejects unexpected rows before copying a profile. The original profile still uses its existing local storage.

## v1.4.0 · Dashboard redesign (merged, PR #27)

- Start with one illustrated invitation to log a session or try fictional data. Returning students keep their earlier insights when the current week is empty.
- Show subject bars, reminders, weekly comparisons and daily activity only when relevant. Find export, sample and reset controls under Manage data. Recovery controls open automatically when needed.

## 1.3.1 — Navigation · 20 December 2026

- Reach Home, Dashboard, History, Study tools and About in the same order from every primary navbar and phone menu.

## 1.3.0 — Roadmap sprint · 19 December 2026

- Expand daily activity to see saved minutes for each of the past 14 local dates.
- Download readable rescue text when storage is uncertain. Keep this copy for safekeeping only. It cannot restore a profile.
- Keep keyboard focus when History switches layouts and distinguish exam actions by subject and date. Improve forced-colors contrast on Dashboard.

- Dashboard compares saved sessions in two adjacent seven-day windows. It shows no numbers when the local view cannot be verified; a relevant peer change requires a fresh load.
- Download a CSV of all confirmed sessions on Dashboard or the displayed matches in History. Known stale, invalid, or incomplete data refuses the download rather than exporting a different set.
- Open the normal study form directly from the first due revision reminder. Only the subject is prefilled; nothing is saved automatically.
- Keep a draft when another tab’s detected change prevents a save. A detected change also blocks unsafe reset or recovery retry. These are not guarantees against simultaneous saves.
- Keep mobile History filter keyboard focus inside the sheet; identify invalid goal and exam inputs at focus time. Distinguish unreadable records from empty data, and keep CSV and revision announcements separate.
- Know when Dashboard and History summaries reflect only recovered sessions, not a complete set.
- Home and About fit a 320 px viewport in the 200%-text simulation, with links and keyboard destinations preserved.
- Pressing Enter on Manage exams moves keyboard focus to the Study tools heading; primary navigation keeps its existing focus behavior.
- The Confidence field explains which end of the scale is low and high to assistive technology, alongside any validation error.
- At larger text sizes, Session and Exam headers wrap where needed without shrinking controls or changing the save flow.
- Focus, backup/restore/Undo, Compact spacing, private recap and offscreen History layout remain isolated proofs, not release features. See the [sprint checkpoint](docs/planning/roadmap-sprint-checkpoint.md).

## 1.2.1 — About

- Compare two equally long sessions and follow the Science example to see why the study date sets the reminder and the earlier confidence rating stays in history.
- Check how 30 more minutes take the rolling week from 30% to 35%. See how Tally rounds the percentage and caps the bar.
- Find the browser storage warning, creator links and Open TALLY together at the end of a continuous page.

### 1.2.0 — Home and About

- Open Home on a first visit and Dashboard when sessions or exams are saved. Existing direct study links still work.
- See the start of the weekly review alongside the opening on laptops. Home now explains that records stay in the browser and no account is needed.
- Follow the three-day Science reminder into the example session on Motion. The phone review keeps the weekly goal on one line when space allows and separates weekday labels at larger text sizes.
- See the Science session, weekly progress and revision result together. Compare Thursday’s confidence with today’s and see why the reminder cleared.
- Explore History, the study streak and exam countdowns in the new “Beyond this week” section on Home.
- Find Open TALLY and About together above the footer, with a reminder that clearing site data can erase study records.
- Keep Open TALLY text readable when hovering over or pressing the button on Home and About.
- Follow a fictional Science session from a seven-day chart to its updated weekly goal and revision reminder. Read About for the calculation rules and where records live.
- Share the responsive navigation and Indigo Ink and Berry colours across public pages, study screens and dialogs.

## 1.1.2 - Floating navigation and theme polish

- Scroll past 40 pixels to bring the header and tabs together in a narrower floating bar. Scroll back to the top to expand it. The bar stays expanded with reduced motion enabled.
- Keep the sun or moon still when the circular theme reveal finishes.
- Smooth the change in width, tint and blur when you reverse direction mid-scroll.
- Include [agent rules and skills](.agent/README.md) with a guide for contributors.
- Added a [commit history](HISTORY.md#commit-history-through-v111) covering repository setup, the Git workflow and all 14 version branches through v1.1.1. Each release links to its pull request and merge commit.

## 1.1.1 - Theme toggle

- Switch between light and dark with one button. Tally follows the device theme until you make a choice.
- Restore the circular reveal from your click or tap in both directions. Keyboard users and people who prefer reduced motion get an immediate palette change.

## 1.1.0 - Interface redesign

- See weekly progress, revision reminders, subject charts and study streaks together on the Dashboard.
- Search History and review confidence scores alongside each session.
- Track exams with countdowns and use the updated session, goal and exam forms in light and dark modes.

## 1.0.0 - production release package

Package the application, screenshot gallery, dependency inventory and contributor guide for private review.

Source revision bff7ff4. No deployment or public release is implied.

## 0.11.0 - quality assurance

Defer hidden chart details and locale setup. Verify the keyboard walkthrough and cross-browser behavior.

Source revision bff7ff4.

## 0.10.0 - user experience

Keep keyboard focus predictable when leaving dialogs, editing exams and returning to History.

Source revision 7bc5566.

## 0.9.0 - study tools

Start with sample sessions or an empty planner, reset local data, track streaks and manage exam countdowns.

Source revision 0fee346.

## 0.8.0 - smart reminders

See revision reminders and goal feedback that refresh when the local day changes.

Source revision a1fcecc.

## 0.7.0 - study insights

Compare subject totals, expand daily details and identify the lowest confidence ratings.

Source revision c6ed3de.

## 0.6.0 - progress dashboard

Set a weekly goal and see the last seven days of study against it.

Source revision c6ed3de. Subject analytics and chart tests follow in 0.7.0.

## 0.5.0 - search and filters

Find sessions by text, subject and date without changing weekly totals.

Source revision 5b117aa.

## 0.4.0 - session management

Browse sessions by local date, correct a record or confirm its deletion.

Source revision b849742.

## 0.3.0 - study logging

Log subjects, topics, dates, minutes and confidence. Preview the effect on weekly progress before saving.

Source revision 558a81d.

## 0.2.0 - application shell

Navigate between Dashboard and History, choose a theme and recover from local storage errors.

Source revision ee1d758.

## 0.1.0 - Project foundation

- Set up the build, local storage validation, recovery tests and browser checks.
- Load the Tally mark and self-hosted DM Sans with tabular digits.
- Adapted from ee1d758 with runtime notices and CI configuration from bff7ff4. The logo-only entry point isolates the foundation from the next application shell milestone.
