# TALLY · See where your time goes

**StudySprint · Smart Study Planner · IAIB 2026 · PS03**

TALLY helps students decide what to study next. Log a session with a confidence rating, compare time across subjects and see which subjects need another visit. No account required.

[Run locally](#run-locally) · [Judge quick demo](#judge-quick-demo) · [Competition walkthrough](docs/submission/competition-demo.md) · [Screenshots](docs/assets/screenshots/README.md) · [Tools and libraries](#assets-and-tools)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/screenshots/roadmap/profile-dashboard-dark-desktop.png">
  <img src="docs/assets/screenshots/roadmap/profile-dashboard-light-desktop.png" alt="TALLY Dashboard with the fictional study week and daily activity expanded">
</picture>

*Local Chromium captures from the unreleased v1.4.0 candidate using fictional data in a separate profile.* [Phone-width Dashboard](docs/assets/screenshots/roadmap/profile-dashboard-light-phone.png) · [History](docs/assets/screenshots/roadmap/profile-history-csv-light-desktop.png) · [Focus](docs/assets/screenshots/roadmap/profile-focus-dark-phone.png) · [Study reports](docs/assets/screenshots/roadmap/profile-study-tools-reports-light-desktop.png)

## Judge quick demo

Start in a fresh browser profile. Choose **Open TALLY → Load sample data**. All six checks work in the original profile.

| Check | What to do | What to look for |
| --- | --- | --- |
| **F5 · Goal and dashboard** | Inspect the weekly progress bar and subject chart. | Three 60-minute sessions total **3 h**, or **30%** of the 10-hour goal. |
| **F1 · Add a session** | Choose **Log study for Science**. Try **Save session** with minutes and confidence blank, then enter 30 minutes and confidence 4 for today and save. | Required fields show errors on the first attempt. The valid session takes the total to **3 h 30 min (35%)**. |
| **F6 · Smart alerts** | Compare the Dashboard before and after saving Science. | The three-day revision reminder clears and time remaining falls from **7 h** to **6 h 30 min**. The earlier confidence rating of 1/5 remains in the summary. |
| **F2 · Saved history** | Reload and open **History** in the same browser and site. | Four sessions remain, with the newest dates first. |
| **F4 · Search and filter** | Search for Science, then restrict the date range to today. | Two matching sessions narrow to the new 30-minute entry. Filtering leaves the weekly total unchanged. |
| **F3 · Edit and delete** | Edit the new entry to 45 minutes and check Dashboard. Return to History and use **More → Delete session** to delete only that entry. | Progress reaches **3 h 45 min (37%)**, then returns to **3 h (30%)**. The Science reminder returns. |
| **F5 · Change the goal** | On Dashboard, choose **Edit goal**, enter 12 hours and 0 minutes, then choose **Save goal**. | The same 3 hours now count for **25%**, with 9 hours remaining. |

For the full walkthrough, see the [competition demo](docs/submission/competition-demo.md) and [browser checks for each requirement](docs/submission/README.md#six-required-features).

### Explore the separate profile

On Dashboard, open **Manage data → Local profiles → Review local copy → Create separate copy → Use separate profile**. This copies the fictional records into a separate browser database. Changes stay in the profile you select. Use **Local profiles → Return to original profile** to switch back.

- In **Focus**, start a one-minute countdown. When it finishes, choose **Review**, enter a subject and confidence, then choose **Review changes → Save to History** to count the time.
- Open **Study tools** for reports, **Study plan**, **Personal progress** and **Preferences**. Try a subject goal or change the layout to Compact. **Reset appearance** keeps the other choices and study records.
- Under **Manage data**, choose **Back up → Download** to keep a private JSON file. Use **Restore a Tally backup** to preview replacement. Read the [backup and Undo limits](#back-up-the-separate-profile) before confirming.

The new session clears the reminder because **revision depends on recency**. Science still appears under **Weakest subject** because TALLY keeps the lowest confidence rating across the full history. That rating is a student's self-assessment, not a measure of mastery.

| For | Start here |
| --- | --- |
| Evaluating the six required features | [Review guide](docs/submission/README.md) · [Scoring criteria](docs/IAIB-2026-StudySprint.md#10-evaluation--100-marks) · [Tools and credits](docs/submission/tool-disclosures.md) |
| Running and testing TALLY | [Local setup](#run-locally) · [Verification](#verify) · [Privacy](#privacy-and-limitations) |
| Following development | [Version history](HISTORY.md) · [Changelog](CHANGELOG.md) · [Branch conventions](CONTRIBUTING.md) · [Roadmap](docs/planning/ROADMAP.md) |

**Unreleased roadmap branch** · [Changes](CHANGELOG.md) · [Verification](docs/planning/ROADMAP-VERIFY.md) · [Remaining work](docs/planning/ROADMAP-PROGRESS.md)

<details>
<summary>Earlier versions and public page navigation</summary>

## What this version includes

This branch previews **v1.4.0** (unreleased). The prepared demo video shows **v1.2.1**. To reproduce the version in this repository, run it locally. The hosted version can change independently.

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

</details>

## Export study sessions

On Dashboard, **Manage data** exports all saved sessions. In History, the export follows the displayed search and filters. If Tally detects that another tab changed the sessions, reload before exporting. A CSV is a readable spreadsheet copy. Anyone you share it with can read the subjects and topics. Use JSON for a restorable backup. See the [spreadsheet import guide](docs/csv-import.md).

## How Tally calculates progress

| Feature | Rule |
| --- | --- |
| Weekly goal | Today and the previous six local calendar dates. The default is 10 hours. Edit the hours and minutes on Dashboard. Progress rounds down. At 12 h of 10 h the bar is full and the text shows 120%, 2 hours over. |
| Subject chart | Normalize case and repeated spaces. Use the newest surviving spelling. Each bar compares the subject's minutes with the largest weekly subject total. Expand it for daily values. |
| Confidence | Start with the lowest individual rating across all eligible history. Resolve ties by lower average, then the more recent minimum, then subject name. |
| Revision | A subject is due after three calendar days without a session. Meeting the weekly goal leaves these reminders active. |
| Streak | Count distinct consecutive study dates ending today or yesterday. Longest streak includes earlier runs. |
| Exams | Show the earliest upcoming exam, including today. A countdown changes with the local date. Exams add no study minutes. |

History filters affect the list and its CSV export. Dashboard totals always use the full set of eligible records. Session entry validates dates, whole minutes, confidence and a maximum of 1,440 minutes per day. Tally follows your device theme until you choose light or dark mode, then remembers your choice on this device.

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

Open **Dashboard → Manage data → Local profiles** and choose **Review local copy**. Check the sessions, exams, goal and theme, then choose **Create separate copy**. TALLY keeps your original records. The copy lives in IndexedDB on this site and shares the same risk of loss if you clear site storage.

Choose **Use separate profile** to switch after verification. The two profiles change independently. Close or reload other tabs before continuing. To return, open **Local profiles** and choose **Return to original profile**. Changes in the separate profile stay there. A recovery copy, unreadable record or unverified timer can block copying.

If TALLY cannot open a selected profile, use **Try again** or **Check for rescue copy**. If the stored identity matches and the record can be represented as text, **Download rescue text** saves a private copy for inspection. It may include timer details. You cannot restore this file in TALLY. **Open original profile** switches back without erasing the separate profile.

**Clear all data** applies to the profile you have open. It resets the weekly goal to 10 hours and the theme to System. Check any recovery warning before assuming a reset finished. A separate profile survives clearing the original, and vice versa.

### Back up the separate profile

On Dashboard, open **Manage data** and choose **Back up**. Review the counts before choosing **Download**. The JSON file contains private study details, including saved review drafts. Keep it somewhere private. Running and paused timers, unsaved edits, recovery copies and device history stay out of the file. If the profile changes, cancel and reopen the summary. Use **Restore a Tally backup** to check a file, preview what changes and confirm replacement. Finish any running or paused timer first. Keep a backup of the current profile. A second successful restore replaces the prior Undo copy. **Undo last restore** is available until the next edit or seven days. Imported pending reviews stay unconfirmed. New backups link confirmed Focus runs to their History entries. Older backups can lack these links. Check History before saving a retained review. If verification fails, reload and inspect History before retrying.

In a separate profile, open **Study tools** to compare weeks or months, check confidence trends, try a goal without saving it, and review 12 weeks of study activity. Use **Study plan** to set subject goals, plan around exams and adjust recurring study or revision dates. Suggestions use logged study and cannot measure readiness.

**Personal progress** lets you choose private recaps, milestones, rest days and personal bests. The sharing preview sends nothing. **Preferences** controls layout, theme, revision reminders and formats. The selected start of week applies to weekly reports. Your goal continues to use the last seven days. English is the only reviewed language. Profile backups also carry saved plans and choices. Restoring an older file that lacks these choices resets them.

Open **Help and walkthrough** below the study workspace to follow five steps or search the FAQ. Walkthrough checkmarks last until you leave that page. Help and About load on demand and may require a connection.

In Focus, choose **Presets** to pin up to three routines. Picking a routine loads it without starting the timer. During Pomodoro, timing changes default to **Next cycle**. Choose **Next round** to change the next eligible focus round without shortening the current break. A pending review has its own discard action, separate from stopping a running timer.

If creating a separate profile is interrupted, open **Review local copy** and choose **Verify unfinished copy**. Check the preview before confirming. If the original records have changed, Tally keeps both copies and blocks the switch. Keep using your original profile.

If you go offline with Tally already open, keep that tab open. You can still view study records and export CSV. An open separate profile also supports local session entry and navigation to Focus. Opening a new tab, reloading or restarting the browser may require a connection.

Only starting a JSON backup updates its date. This date cannot tell you whether the file reached your downloads folder. The browser may decline a request to keep device storage persistent. A storage estimate cannot guarantee that the browser will accept a write. Keep a separate copy of the file.

Reminders appear after both 30 elapsed days and 10 newly confirmed sessions. Without a recorded backup or prior baseline, counting starts with the first new session or reminder preference. Older sessions and sample records do not count. Snooze for 1, 7 or 30 days, or turn reminders off under **Backup settings**.

### Focus in the separate profile

Choose **Start focus** on Dashboard for a 25-minute countdown with a blank subject. In Focus, **Quick settings** lets you choose where Dashboard starts open and enable optional completion sound. The tab title shows time and completion without the subject.

Open **Focus** to choose Countdown, Pomodoro or Stopwatch. You can pause a timer and move between study pages. On return, check the elapsed time and the local date. Finished timers stay pending and do not affect totals. Choose **Review** to edit the subject, topic, date and minutes and select confidence. **Review changes** prepares the entries for confirmation. Only **Save to History** records the study time.

If a timer start fails and Tally verifies there is no saved run, choose **Retry** or **Continue without saving**. A temporary timer lasts only in this tab. Other tabs cannot coordinate it. Refreshing or closing loses it, and it cannot add time to History. If a saved timer change fails during a run, use **Retry** to apply the original action at its original time.

The prepared review survives reload. Choose **Keep draft** before leaving to preserve incomplete edits, including a missing confidence rating. This leaves History unchanged. In **Presets**, save your current setup with a name and optional subject. Pin up to three routines. Selecting a saved routine loads the settings without starting a timer. Clearing the separate profile also removes its presets.

**Fullscreen** requests browser fullscreen. If the browser refuses, the expanded view keeps the timer running. Press Escape to return. Temporary mode and parts of the timer acceptance suite remain open.

See the [dependency inventory](docs/submission/dependencies.tsv) for lockfile versions, including optional packages.

The production build includes the [MIT licence and copyright notice for React, React DOM and Scheduler](public/THIRD-PARTY-NOTICES.txt). When updating runtime dependencies, compare the package versions and licence texts against the notice before rebuilding.

## Tools and credits

Affan built TALLY as a non-commercial student project with AI assistance in planning, implementation, debugging, testing, review and documentation. ChatGPT prepared this README and checked the two existing captures. The study calculations run locally without an AI service.

The [agent guide](.agent/README.md) lists optional project rules and skill collections. You can run and test Tally without installing an agent.

The [tool ledger](docs/submission/tool-disclosures.md) records who used each tool and at which stage. The [dependency inventory](docs/submission/dependencies.tsv) lists package versions, including transitive and optional dependencies.

| Work | Tools and libraries |
| --- | --- |
| AI-assisted planning, implementation, testing and review | T3 Code, OpenAI ChatGPT (Dot and subagents), OpenAI Codex (GPT-6.3 Astra and GPT-6.2 Sol), GPT-6 Luna, Terra, GPT workers, Claude Sonnet 5.5 and Opus 5.5, Gemini 4 Hydrogen via Antigravity |
| Repository navigation and design guidance | Codebase Memory MCP, Ponytail, DevForge, UIForge, partial AutoForge and QualityForge review, Affan Portfolio V3 scroll reference and visual references supplied by Affan |
| Development and research | PowerShell, Git, GitHub, GitHub CLI, GitHub connector, Composio and web research on the IAIB brief and Vercel terms |
| Browser app | JavaScript, TypeScript, React, React DOM, Scheduler, CSS, SVG, localStorage and IndexedDB |
| Build and static checks | Node.js, npm, Vite, `@vitejs/plugin-react`, `@types/node`, `@types/react`, `@types/react-dom`, ESLint, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh` and `globals` |
| Tests and accessibility | Vitest, jsdom, Testing Library (`@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`), Playwright (`@playwright/test`), Chromium, Firefox, WebKit and axe (`@axe-core/playwright`) |
| Performance and export checks | Chrome DevTools, Chromium CPU profiler, Lighthouse and LibreOffice Calc for the documented CSV import check |
| Fonts and preparation | Google Fonts, Fontsource Variable (`@fontsource-variable/dm-sans`, `@fontsource-variable/newsreader`), Python, fontTools, Brotli, opentype.js and wawoff2 |

Newsreader is distributed under the [SIL Open Font License](public/fonts/newsreader-license.txt).

Newsreader comes from Fontsource Variable under the [SIL Open Font License](public/fonts/newsreader-license.txt).

DM Sans — Copyright 2014 The DM Sans Project Authors. The local Tally DM Sans variant is distributed under the [SIL Open Font License 1.1](public/fonts/OFL.txt). It adds a tabular alternative for each digit, reusing the original shapes. The source is the Latin variable WOFF2 from @fontsource-variable/dm-sans 5.3.1 (v17).

The [checked-in WOFF2](public/fonts/dm-sans-latin-wght-normal.woff2) has SHA-256 `0408a77ceaec1866e66d2798938959fa161a840566c110e23fb0450c2deedd70`. Rebuilding can produce a different hash even when the glyphs, spacing and OpenType features match.

To regenerate the font after `npm ci`, use Python with fontTools 4.62.1 and Brotli 1.2.0. Run `python scripts/build-tabular-font.py` to verify the source hash and generate the variant. Run `npm run check:fonts` to check glyph coverage and digit widths, then `npm run build` and `npm run test:e2e -- typography.spec.ts` to verify alignment in the browser.


## Project records

[Project brief](docs/IAIB-2026-StudySprint.md) · [Version history](HISTORY.md) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Roadmap](docs/planning/ROADMAP.md) · [Local test evidence](docs/planning/roadmap-sprint-review.md)

The first twelve versions were reconstructed during repository migration. Their pull request dates reflect that migration. See the [review guide](docs/submission/README.md) for the source history and submission evidence.
