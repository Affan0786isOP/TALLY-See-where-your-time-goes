# TALLY · See where your time goes

**StudySprint · Smart Study Planner · IAIB 2026 · PS03**

TALLY helps students decide what to study next. Log a session with a confidence rating, compare time across subjects and see which subjects need another visit. No account required.

[Open TALLY](https://tally.affan.co.in/) · [Review the six requirements](docs/submission/README.md#six-required-features) · [Run locally](#run-locally) · [Tools and credits](#tools-and-credits)

## What changes after 30 minutes of Science?

<p align="center">
  <img width="310" src="docs/assets/screenshots/sprint-science/science-before.png" alt="Before studying Science, 3 of 10 hours logged (30%). Science is due after three days and has a low of 1/5.">
  <img width="310" src="docs/assets/screenshots/sprint-science/science-after.png" alt="After studying Science, 3 hours 30 minutes logged (35%). No revision is due. The earlier 1/5 remains.">
</p>

The new session clears the reminder because **revision depends on recency**. Science still appears under **Weakest subject** because TALLY keeps the lowest confidence rating across the full history. That rating is a student's self-assessment, not a measure of mastery.

*Matched crops from the same fictional profile, 16 December 2026. Captured locally in Chromium at an emulated 390 × 844 viewport on the sprint build. [Capture details](docs/assets/screenshots/sprint-science/README.md) · [Desktop and mobile gallery in both themes](docs/assets/screenshots/README.md)*

## Try it in 60 seconds

Use a fresh browser profile so the example stays separate from your own records.

| Action | Expected result |
| --- | --- |
| Select **Open TALLY** and **Try sample data**. | Three sessions total 3 hours toward a 10-hour goal. Science is due. |
| Choose **Add session**. Save Science for today with 30 minutes and confidence 4/5. | Progress reaches 35% with 6 hours 30 minutes left. |
| Reload, search **History** for Science and edit the new session to 45 minutes. | Dashboard shows 3 hours 45 minutes and 37%. TALLY rounds down. |
| Under **More**, delete only the session you added. | Progress returns to 30% and Science is due again. |

## What this version includes

This branch previews **v1.4.0** (unreleased). The prepared demo video shows **v1.2.1**. To reproduce the version in this repository, run it locally. The hosted version can change independently.

Choose **Add your first session** to begin. **By subject** shows this week’s logged time. **Weekly comparison** appears when both seven-day periods have sessions. Expand **Daily activity** to inspect individual dates. When this week is empty, earlier confidence ratings and due reminders remain visible. **Log study** prefills the first due subject. You still choose the details and save the session yourself.

### Export study sessions

On Dashboard, **Manage data** lets you export all saved sessions once you have at least one. In History, the export follows the displayed search and filters. If Tally detects that another tab changed the sessions, reload before exporting. A CSV is a spreadsheet copy, not a restorable backup; anyone you share it with can read the subjects and topics. See the [spreadsheet import guide](docs/csv-import.md).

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

```sh
npm run check
npx playwright install chromium firefox webkit
npm run test:e2e
npx playwright test --config playwright.qa.config.ts
```

`npm run check` runs lint, type checks, unit and component tests, the build, asset budgets, acceptance ID checks and font verification. `npm run test:e2e` runs the default Chromium phone- and desktop-width checks. `npx playwright test --config playwright.qa.config.ts` runs the separate QA projects, including Firefox, WebKit and Chromium with reduced motion. Run the two browser suites separately with port 4174 free, or set `PW_PORT` to another free port. Record the checked-out revision and any failures or skips.

## Privacy and limitations

Study records stay in this browser profile on this site. There is no account, cloud backup or cross-device sync. Private browsing, clearing site storage or changing the origin can make records unavailable. Reload after another tab makes changes. Confirming **Clear all data** removes Tally records and the recovery copy, restores the 10-hour goal and resets the theme. Check any backup removal warning before assuming the reset finished.

This version has no persistent focus timer, CSV restore or undo. See the [dependency inventory](docs/submission/dependencies.tsv) for lockfile versions, including optional packages.

The production build includes the [MIT licence and copyright notice for React, React DOM and Scheduler](public/THIRD-PARTY-NOTICES.txt). When updating runtime dependencies, compare the package versions and licence texts against the notice before rebuilding.

## Tools and credits

Affan built TALLY as a non-commercial student project with AI assistance in planning, implementation, debugging, testing, review and documentation. ChatGPT prepared this README and checked the two existing captures. The study calculations run locally without an AI service.

The [agent guide](.agent/README.md) lists optional project rules and skill collections. You can run and test Tally without installing an agent.

- **App and build:** React, React DOM, TypeScript, CSS, SVG, Node.js, npm and Vite.
- **Verification:** ESLint, Vitest, Testing Library, jsdom, Playwright, axe and Lighthouse (recorded candidate audits).
- **Development and review:** The project record includes T3 Code, OpenAI Codex, Claude, Gemini Hydrogen, Ponytail, Codebase Memory and selected DevForge guidance. See the [tool ledger](docs/submission/tool-disclosures.md) for stage-specific usage and [dependency inventory](docs/submission/dependencies.tsv) for library versions.

Newsreader comes from Fontsource Variable under the [SIL Open Font License](public/fonts/newsreader-license.txt).

DM Sans — Copyright 2014 The DM Sans Project Authors. The local Tally DM Sans variant is distributed under the [SIL Open Font License 1.1](public/fonts/OFL.txt). It adds a tabular alternative for each digit, reusing the original shapes. The source is the Latin variable WOFF2 from @fontsource-variable/dm-sans 5.3.1 (v17).

The [checked-in WOFF2](public/fonts/dm-sans-latin-wght-normal.woff2) has SHA-256 `0408a77ceaec1866e66d2798938959fa161a840566c110e23fb0450c2deedd70`. Rebuilding can produce a different hash even when the glyphs, spacing and OpenType features match.

To regenerate the font after `npm ci`, use Python with fontTools 4.62.1 and Brotli 1.2.0. Run `python scripts/build-tabular-font.py` to verify the source hash and generate the variant. Run `npm run check:fonts` to check glyph coverage and digit widths, then `npm run build` and `npm run test:e2e -- typography.spec.ts` to verify alignment in the browser.


## Project records

[Project brief](docs/IAIB-2026-StudySprint.md) · [Version history](HISTORY.md) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Roadmap](docs/planning/ROADMAP.md) · [Local test evidence](docs/planning/roadmap-sprint-review.md)

The first twelve versions were reconstructed during repository migration. Their pull request dates reflect that migration. See the [review guide](docs/submission/README.md) for the source history and submission evidence.
