# TALLY · See where your time goes

**IAIB 2026 · StudySprint — Smart Study Planner**

Log a study session, see where the last seven days went and decide what to revise next. TALLY keeps records in your browser and works without an account.

[Try it in 60 seconds](#try-it-in-60-seconds) · [Judge review and six requirements](docs/submission/README.md#six-required-features) · [Project brief](docs/IAIB-2026-StudySprint.md) · [Screenshot gallery](docs/assets/screenshots/README.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/v1.2.0/dashboard-1280-dark.png">
  <img src="docs/assets/screenshots/v1.2.0/dashboard-1280-light.png" alt="TALLY Dashboard showing three hours of study towards a ten-hour goal and a Science reminder">
</picture>

*Fictional Dashboard, captured locally in Chromium from v1.2.0. The [gallery](docs/assets/screenshots/README.md) labels each screenshot’s version and includes both themes and phone-width examples.*

## Explore the project

| For | Start here |
| --- | --- |
| Evaluating the six required features | [Review guide](docs/submission/README.md) · [Scoring criteria](docs/IAIB-2026-StudySprint.md#10-evaluation--100-marks) · [Tools and credits](docs/submission/tool-disclosures.md) |
| Running and testing TALLY | [Local setup](#run-locally) · [Verification](#verify) · [Privacy](#privacy-and-limitations) |
| Following development | [Version history](HISTORY.md) · [Changelog](CHANGELOG.md) · [Branch conventions](CONTRIBUTING.md) · [Roadmap](docs/planning/ROADMAP.md) |

**Unreleased roadmap branch** · [Changes](CHANGELOG.md) · [Verification](docs/planning/ROADMAP-VERIFY.md) · [Remaining work](docs/planning/ROADMAP-PROGRESS.md)

## Try it in 60 seconds

1. In a fresh browser profile, choose **Open TALLY** on Home to reach Dashboard. Choose **Load sample data**. The three fictional sessions total 3 hours, or 30% of the 10-hour goal. Science has the lowest confidence and is due for revision.
2. Choose **Add session**, enter Science for today, select 30 minutes and confidence 4, then save. The total rises to 3 hours 30 minutes, or 35%, with 6 hours 30 minutes left. The Science reminder clears. The earlier 1/5 remains in the all-time confidence summary.
3. Reload and search **History** for Science: the new session survives. Edit it to 45 minutes to check that Dashboard reaches 3 hours 45 minutes (37%). Delete only that new session via **More**: the total returns to 3 hours (30%) and the reminder comes back.

For the exact checks behind these results, see [the F1–F6 review](docs/submission/README.md#six-required-features).

## Home and About in v1.2.1

A first visit opens Home. **How it works** follows a fictional week through one more Science session. About shows why Sunday’s session clears the reminder, how it takes the weekly total from 30% to 35% and where your records stay. **Open TALLY** takes you to Dashboard. Neither public page loads samples into your records.

A visit to the bare address opens Dashboard when this browser has saved sessions or exams. Use `/#/home` or `/#/about` to visit the public pages directly. The study routes remain `/#/dashboard`, `/#/history` and `/#/study-tools`. The header switches to a menu on narrow screens.

See the [v1.2.0 handoff](docs/planning/v1.2.0-handoff.md) and [v1.2.1 About review](docs/planning/v1.2.1-about-page.md) for verification.

<details>
<summary>Theme and navigation changes in v1.1</summary>

Version 1.1.1 adds a single light and dark mode toggle with a circular reveal from the point you click or tap.

### Navigation in v1.1.2

Scroll past 40 pixels to shrink the header into a floating bar. Scroll back to 40 pixels or less to expand it. With reduced motion enabled, the bar stays expanded. On short screens or with enlarged text, it scrolls away to leave room for the page. WebKit switches themes immediately to avoid a crash during navigation. In browsers that show the circular reveal, the theme icon stays still when it finishes.

</details>

## What changed in v1.3.0

The v1.3.0 Dashboard added two seven-day periods, daily totals, CSV export and a **Log study** shortcut for the first due revision subject. The shortcut prefills the subject. You decide when to save.

## Trying the unreleased branch

Use **Local profiles** on Dashboard to review a separate copy. The original stays in this browser. Changes in the two profiles do not sync. Use fictional data when testing recovery.

- **Start focus** begins a 25-minute countdown. You can change the start view in Focus settings. A finished timer counts only after you review it and choose **Save to History**.
- Under **Study tools**, open **Preferences** to change layout, theme, reminders or display formats. **Reset appearance** keeps the other choices and study records.
- Under **Your data**, download a JSON backup before replacing records. Keep the file private. It includes pending reviews and excludes running and paused timers. Check the preview before confirming a restore. Undo ends after seven days or at the next qualifying edit. A storage estimate cannot guarantee that the browser will accept a write.

### Export study sessions

On Dashboard, **Your data** exports all saved sessions. In History, the export follows the displayed search and filters. If Tally detects that another tab changed the sessions, reload before exporting. A CSV is a spreadsheet copy, not a restorable backup; anyone you share it with can read the subjects and topics. See the [spreadsheet import guide](docs/csv-import.md).

## How Tally calculates progress

| Feature | Rule |
| --- | --- |
| Weekly goal | Today and the previous six local calendar dates. The default is 10 hours. Edit the hours and minutes on Dashboard. Progress rounds down. At 12 h of 10 h the bar is full and the text shows 120%, 2 hours over. |
| Subject chart | Normalize case and repeated spaces. Use the newest surviving spelling. Each bar compares the subject's minutes with the largest weekly subject total. Expand it for daily values. |
| Confidence | Start with the lowest individual rating across all eligible history. Resolve ties by lower average, then the more recent minimum, then subject name. |
| Revision | A subject is due after three calendar days without a session. Meeting the weekly goal leaves these reminders active. |
| Streak | Count distinct consecutive study dates ending today or yesterday. Longest streak includes earlier runs. |
| Exams | Show the earliest upcoming exam, including today. A countdown changes with the local date. Exams add no study minutes. |

History filters only affect the displayed list. Session entry validates dates, whole minutes, confidence and a maximum of 1,440 minutes per day. Tally follows your device theme until you choose light or dark mode, then remembers your choice on this device.

## Run locally

Use Node.js 24.18.0 and npm 11.16.0, the versions used for local verification.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Stop the server with Ctrl+C. For a production preview run `npm run build` followed by `npm run preview`. Use localhost or HTTPS for secure browser identifiers.

## Verify

The [development checklist](docs/planning/ROADMAP-PROGRESS.md) distinguishes enabled behavior from isolated browser tests.

```sh
npm run check
npx playwright install chromium firefox webkit
npm run test:e2e
npx playwright test --config playwright.qa.config.ts
```

`npm run check` runs lint, type checks, unit and component tests, the build, asset budgets, acceptance ID checks and font verification. `npm run test:e2e` runs the default Chromium phone- and desktop-width checks. `npx playwright test --config playwright.qa.config.ts` runs the separate QA projects, including Firefox, WebKit and Chromium with reduced motion. Run the two browser suites separately with port 4174 free, or set `PW_PORT` to another free port. Record the checked-out revision and any failures or skips.

## Privacy and limitations

Study records stay in this browser on this site. There is no account, cloud backup or cross-device sync. Private browsing, clearing site storage or changing the origin can make records unavailable. Reload after another tab makes changes.

### Local profiles · unreleased

Open **Dashboard → Your data → Local profiles** and choose **Review local copy**. Check the sessions, exams, goal and theme, then choose **Create separate copy**. TALLY keeps your original records. The copy lives in IndexedDB on this site and shares the same risk of loss if you clear site storage.

Choose **Use separate profile** to switch after verification. The two profiles change independently. Close or reload other tabs before continuing. To return, open **Local profiles** and choose **Return to original profile**. Changes in the separate profile stay there. A recovery copy, unreadable record or unverified timer can block copying.

If TALLY cannot open a selected profile, use **Try again** or **Check for rescue copy**. If the stored identity matches and the record can be represented as text, **Download rescue text** saves a private copy for inspection. It may include timer details. You cannot restore this file in TALLY. **Open original profile** switches back without erasing the separate profile.

**Clear all data** applies to the profile you have open. It resets the weekly goal to 10 hours and the theme to System. Check any recovery warning before assuming a reset finished. A separate profile survives clearing the original, and vice versa.

### Back up the separate profile

On Dashboard, open **Your data** and choose **Back up**. Review the counts before choosing **Download**. The JSON file contains private study details, including saved review drafts. Keep it somewhere private. Running and paused timers, unsaved edits, recovery copies and device history stay out of the file. If the profile changes, cancel and reopen the summary. Use **Restore a Tally backup** to check a file, preview what changes and confirm replacement. Finish any running or paused timer first. Keep a backup of the current profile. A second successful restore replaces the prior Undo copy. **Undo last restore** is available until the next edit or seven days. Imported pending reviews stay unconfirmed. New backups link confirmed Focus runs to their History entries. Older backups can lack these links. Check History before saving a retained review. If verification fails, reload and inspect History before retrying.

In a separate profile, open **Study tools** to compare weeks or months, check confidence trends, try a goal without saving it, and review 12 weeks of study activity. Use **Study plan** to set subject goals, plan around exams and adjust recurring study or revision dates. Suggestions use logged study and cannot measure readiness.

**Personal progress** lets you choose private recaps, milestones, rest days and personal bests. The sharing preview sends nothing. **Preferences** controls layout, theme, revision reminders and formats. The selected start of week applies to weekly reports. Your goal continues to use the last seven days. English is the only reviewed language. Profile backups also carry saved plans and choices. Restoring an older file that lacks these choices resets them.

Open **Help and walkthrough** below the study workspace to follow five steps or search the FAQ. Walkthrough checkmarks last until you leave that page. Help and About load on demand and may require a connection.

In Focus, choose **Presets** to pin up to three routines. Picking a routine loads it without starting the timer. During Pomodoro, timing changes default to **Next cycle**. Choose **Next round** to change the next eligible focus round without shortening the current break. A pending review has its own discard action, separate from stopping a running timer.

If creating a separate profile is interrupted, open **Review local copy** and choose **Verify unfinished copy**. Check the preview before confirming. If the original records have changed, Tally keeps both copies and blocks the switch. Keep using your original profile.

If you go offline with Tally already open, keep that tab open. You can still view study records and export CSV. An open separate profile also supports local session entry and navigation to Focus. Opening a new tab, reloading or restarting the browser may require a connection.

Only starting a JSON backup updates its date. This date cannot tell you whether the file reached your downloads folder. The browser may decline a request to keep device storage persistent. Keep a separate copy of the file.

Reminders appear after both 30 elapsed days and 10 newly confirmed sessions. Without a recorded backup or prior baseline, counting starts with the first new session or reminder preference. Older sessions and sample records do not count. Snooze for 1, 7 or 30 days, or turn reminders off under **Backup settings**.

### Focus in the separate profile

Choose **Start focus** on Dashboard for a 25-minute countdown with a blank subject. In Focus, **Quick settings** lets you choose where Dashboard starts open and enable optional completion sound. The tab title shows time and completion without the subject.

Open **Focus** to choose Countdown, Pomodoro or Stopwatch. You can pause a timer and move between study pages. On return, check the elapsed time and the local date. Finished timers stay pending and do not affect totals. Choose **Review** to edit the subject, topic, date and minutes and select confidence. **Review changes** prepares the entries for confirmation. Only **Save to History** records the study time.

If a timer start fails and Tally verifies there is no saved run, choose **Retry** or **Continue without saving**. A temporary timer lasts only in this tab. Other tabs cannot coordinate it. Refreshing or closing loses it, and it cannot add time to History. If a saved timer change fails during a run, use **Retry** to apply the original action at its original time.

The prepared review survives reload. Choose **Keep draft** before leaving to preserve incomplete edits, including a missing confidence rating. This leaves History unchanged. In **Presets**, save your current setup with a name and optional subject. Pin up to three routines. Selecting a saved routine loads the settings without starting a timer. Clearing the separate profile also removes its presets.

**Fullscreen** requests browser fullscreen. If the browser refuses, the expanded view keeps the timer running. Press Escape to return. Temporary mode and parts of the timer acceptance suite remain open.

See the [dependency inventory](docs/submission/dependencies.tsv) for lockfile versions, including optional packages.

The production build includes the [MIT licence and copyright notice for React, React DOM and Scheduler](public/THIRD-PARTY-NOTICES.txt). When updating runtime dependencies, compare the package versions and licence texts against the notice before rebuilding.

## Assets and tools

The [agent guide](.agent/README.md) lists optional project rules and skill collections. You can run and test Tally without installing an agent.

- **App and build:** React, React DOM, TypeScript, CSS, SVG, Node.js, npm and Vite.
- **Verification:** ESLint, Vitest, Testing Library, jsdom, Playwright, axe and Lighthouse (recorded candidate audits).
- **Development and review:** The project record includes T3 Code, OpenAI Codex, Claude, Gemini Hydrogen, Ponytail, Codebase Memory and selected DevForge guidance. See the [tool ledger](docs/submission/tool-disclosures.md) for stage-specific usage and [dependency inventory](docs/submission/dependencies.tsv) for library versions.

DM Sans — Copyright 2014 The DM Sans Project Authors. The local Tally DM Sans variant is distributed under the [SIL Open Font License 1.1](public/fonts/OFL.txt). It adds a tabular alternative for each digit, reusing the original shapes. The source is the Latin variable WOFF2 from @fontsource-variable/dm-sans 5.3.1 (v17).

The [checked-in WOFF2](public/fonts/dm-sans-latin-wght-normal.woff2) has SHA-256 `0408a77ceaec1866e66d2798938959fa161a840566c110e23fb0450c2deedd70`. Rebuilding can produce a different hash even when the glyphs, spacing and OpenType features match.

To regenerate the font after `npm ci`, use Python with fontTools 4.62.1 and Brotli 1.2.0. Run `python scripts/build-tabular-font.py` to verify the source hash and generate the variant. Run `npm run check:fonts` to check glyph coverage and digit widths, then `npm run build` and `npm run test:e2e -- typography.spec.ts` to verify alignment in the browser.
