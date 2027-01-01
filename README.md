# TALLY · See where your time goes

**StudySprint — Smart Study Planner | IAIB 2026 · PS03**

Built by [Affan](https://affan.co.in/) as a non-commercial student project with AI-assisted development.

**[Open TALLY — tally.affan.co.in](https://tally.affan.co.in/)** · [Judge walkthrough](#judge-quick-demo) · [Screenshots](#screenshots) · [Tools and libraries](#tools-and-credits) · [Run locally](#run-locally)

## What problem does TALLY solve?

Students often know how long they intended to study, but not how their actual time was distributed or which subjects need revision. TALLY turns daily study logs into a seven-day progress dashboard, reminders and practical next steps. It is designed for laptop and phone, needs no account, and keeps study records in the browser.

## Screenshots

<p>
  <img width="600" src="docs/assets/screenshots/v1.5.2/lumi-desktop-light.jpg" alt="TALLY Dashboard in the paper and red pencil theme: three fictional study sessions, weekly goal and shortfall, revision reminder and Visi avatar.">
  <img width="220" src="docs/assets/screenshots/v1.5.2/lumi-mobile-dark.jpg" alt="The same sample dashboard at phone width in dark mode with the Visi avatar.">
</p>

*Local Chromium captures of v1.5.2, 20 December 2026, fictional records. 1280px light desktop and 320px dark phone width; not physical-device or live-deployment evidence.*

Earlier v1.5.0 palette captures: [Dark Dashboard](docs/assets/screenshots/v1.5.0/dashboard-desktop-dark.jpg) · [First visit](docs/assets/screenshots/v1.5.0/empty-desktop.jpg) · [Home](docs/assets/screenshots/v1.5.0/home-desktop.jpg) · [History](docs/assets/screenshots/v1.5.0/history-desktop.jpg) · [Study tools, dark phone](docs/assets/screenshots/v1.5.0/study-tools-dark-phone.jpg)

<p>
  <img width="570" src="docs/assets/screenshots/v1.5.2/scrollbars-desktop-light.jpg" alt="Lumi coach panel open from the floating launcher in the bottom-right corner, with local study suggestions for Science.">
  <img width="220" src="docs/assets/screenshots/v1.5.2/scrollbars-mobile-dark.jpg" alt="Lumi floating launcher and coach panel at phone width.">
</p>

*Lumi opens from the Visi avatar in the bottom-right corner. Its panel scrolls independently without a visible scrollbar; the rest of TALLY has a thin, theme-aware scrollbar. Local topic controls shown; online inference not demonstrated.*

<p>
  <img width="440" src="docs/assets/screenshots/roadmap/profile-history-csv-light-desktop.png" alt="History with stored study sessions and CSV export.">
  <img width="220" src="docs/assets/screenshots/roadmap/profile-focus-dark-phone.png" alt="Focus timer in a separate local profile on a narrow dark-mode screen.">
</p>

*Earlier v1.4.0 local captures of History and Focus in the previous palette; navigation may differ in the integrated source.*

## Judge quick demo

Open the live link in a fresh/private browser window, then choose **Open TALLY** on Home. On an empty Dashboard choose **Try sample data**. The alternative **Manage data → Load sample data** is also available when sample loading is permitted. All six mandatory features work in the original profile; no optional setup is required.

| Requirement | Try it | Expected outcome |
| --- | --- | --- |
| **F5 — Goal and dashboard** | Review the weekly total, goal bar, weakest subject and chart. | Three fictional 60-minute sessions total **3 h**, **30%** of a 10-hour goal. Science has the lowest historical confidence (1/5). |
| **F6 — Smart alerts** | Read the revision reminder and goal gap. | Science has not been studied for **3 days**; **7 h remain**. |
| **F1 — Add and validate** | Choose **Log study for Science**; submit without minutes or confidence, then enter today, 30 minutes and confidence 4. | Missing required fields are rejected; a valid save takes the total to **3 h 30 min (35%)**. Science has 90 total minutes. |
| **F6 — Recalculate alerts** | Return to Dashboard. | The Science inactivity reminder clears; **6 h 30 min remain**. The earlier 1/5 confidence remains, because confidence and recency are different signals. |
| **F2 — Saved history** | Open History, refresh, or reopen the same browser profile and site. | Four saved sessions remain, newest dates first. |
| **F4 — Search and filter** | Search for Science, then restrict the dates to today. | Two matches narrow to the new 30-minute entry. The Dashboard total does not change. |
| **F3 — Edit and delete** | Edit that entry to 45 minutes, then delete only that entry via **More → Delete session**. | Total becomes **3 h 45 min (37%)**, then **3 h (30%)** again; Science becomes due. |
| **F5 — Change the goal** | Choose **Edit goal**, set 12 h and 0 min, then save. | **25%**, with **9 h remaining**. |

Each entry includes a study date, subject, positive whole minutes and confidence **1–5**; an optional topic helps with search. The default goal is 10 hours and can be changed. History supports corrections, deletion, subject/text/date filtering and CSV export. Use fictional data for judging.

## How progress is calculated

| Metric | Rule |
| --- | --- |
| This week | Today and the preceding six **local calendar dates**, not a fixed Monday-to-Sunday week. Future entries do not count. |
| Weekly progress | Study minutes divided by goal minutes; displayed percent rounds down. The bar caps at 100% while text can show overachievement. |
| Subject chart | Weekly minutes grouped by normalized subject name; case and repeated spaces do not split subjects. |
| Weakest subject | Lowest individual historical confidence, then lower average, more recent minimum and subject name for ties; confidence is self-reported, not mastery. |
| Revision | By default, a subject is due after three calendar days without study. A new recent session clears the alert; changes to records recalculate it. |
| Goal gap | Goal minus eligible minutes; reaching the target does not disable independent revision reminders. |
| Streak | Consecutive distinct study dates ending today or yesterday. |
| Exam countdown | Earliest upcoming exam, including today; exams don't contribute study minutes. |

## Keyboard and phone controls

| Action | How to use it |
| --- | --- |
| Jump past navigation | From the top of the page, press **Tab** to reveal **Skip to main content**, then **Enter** to focus the heading. |
| Save in a session, goal or exam editor | **Ctrl+Enter** or **⌘+Enter** runs the same checks as the Save button. **Escape** closes the editor or asks about unsaved work. |
| Move through Help | Tab to the selected walkthrough step. Use arrow keys to change steps, or Home and End to jump to the first and last. |
| Use Lumi on a short phone screen | Tap **Lumi** beside **Add session**. Scroll within the panel to reach the question field. The avatar returns when there is room. |

[Skip control](docs/assets/screenshots/v1.5.3/skip-navigation.jpg) · [Phone session editor](docs/assets/screenshots/v1.5.3/session-dark.jpg) · [Landscape controls](docs/assets/screenshots/v1.5.3/short-dashboard.jpg) · [Typing in Lumi](docs/assets/screenshots/v1.5.3/lumi-compact.jpg)

*These v1.5.3 screenshots use fictional records in local Chromium on 21 December 2026. The short viewport simulates the space left by a phone keyboard.*

## Optional features

- **Exam countdown and streaks:** add fictional exams in Study tools; review study dates, confidence and revision prompts.
- **Lumi study coach:** open the floating Visi avatar or the compact Lumi button (**Lumi · What should I study next?**) at the bottom-right of Dashboard. Its scrollbar is hidden, but you can still scroll by wheel, touch or keyboard; forced-colour settings keep native scrollbars. Close the non-modal panel using its close button or Escape; focus returns to the launcher. Choose a topic and time budget for recommendations based on the actual local dashboard facts (progress, due subjects, lowest confidence and exams). No study minutes are saved until the normal session form is confirmed.
- **Focus timer:** Countdown, Pomodoro and Stopwatch, presets, mini timer and review before crediting History.
- **Study reports and plans:** compare periods, simulate goals, set subject targets and exam plans, and adjust revision preferences.
- **Data protection:** CSV export, private JSON backup/restore, time-limited Undo, and separate local profiles.

For the extended Focus, reporting and backup features, choose **Dashboard → Local profiles → Review local copy → Create separate copy → Use separate profile**. The original records remain intact. Use **Return to original profile** to switch back. The six competition tasks do not depend on this optional workflow.

### Lumi: how AI and privacy work

Lumi's recommendations and numeric facts are calculated on-device, using deterministic rules. **Ask online** optionally classifies an English question into five study topics (or unknown) using a server-side MiniLM-L6-v2 sentence-similarity model via the same-origin `/api/lumi` Python function; it is not a generative chatbot. The interface previews the allowlisted study words that will be sent. It does not send stored study records, subject names from the dashboard, numeric durations or chat history. An entered word that also belongs to the vocabulary can still appear in the preview; do not enter personal details. The hosting service receives ordinary request metadata. The model downloads pinned, checksum-verified assets from Hugging Face on first use. There is no commercial LLM API key and no login; local topic buttons remain usable if online matching fails or the student chooses not to send a question. No camera or microphone is used. Online production availability, hosting terms and age eligibility must be checked separately from the local implementation.

## Privacy and limitations

- Study records, exams, goals and preferences are kept in localStorage or the opt-in IndexedDB profile on the same browser origin. There is no account or cloud study-data sync.
- Clearing site data, private browsing, changing site origin or device may remove access to records. Export CSV for viewing or a private JSON backup from the separate profile for recovery. Restore replaces that profile and Undo expires after the next edit or seven days.
- Reload after detected changes from another tab. If storage cannot be verified, follow the recovery notice rather than treating the dashboard as complete.
- Offline operation is limited to already-loaded views and supported local operations; cold launch, lazy-loaded screens and online Lumi matching may require a connection.
- The optional coach suggests study actions, not educational diagnoses or guarantees. Fictional sample data is available; no real personal details are required for the competition.

## Run locally

Node.js 24.18.0 and npm 11.16.0 are the contributor-pinned tools.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For a production preview use `npm run build` then `npm run preview`. The Vite server supports Lumi local topics; the optional matching endpoint needs a Python-capable same-origin deployment or local handler. To reproduce the real model tests, install `requirements.txt` in an isolated Python environment and run `python -m unittest discover -s tests -p test_lumi.py`.

## Indexability release gate

Only after the owner confirms lasting public hosting and approves production release, configure `TALLY_INDEXABLE=1` and `SITE_URL=https://tally.affan.co.in/` for the Vercel **production** environment. The production build emits canonical URLs and a sitemap for Home and About only. Local and preview builds remain `noindex, follow` and omit the sitemap and production canonicals, even if they inherit the flag. Preserve deployment protections; noindex is not access control. The hash-based study dashboard, history, tools and local records are not separate indexable pages. Do not submit the sitemap or request indexing until the approved public release is verified.

## Verify

```sh
npm run check
npx playwright install chromium firefox webkit
npm run test:e2e
npx playwright test --config playwright.qa.config.ts
```

The full check runs ESLint, TypeScript, Vitest, production build, asset budgets, acceptance ID and font verification. Run the browser suites sequentially with port 4174 free (or set PW_PORT). The source includes tests for F1–F6, storage/restart, validation, responsive operation, keyboard, axe accessibility and optional features. Phone-width emulation is not a physical-phone test.

**Earlier v1.4.1 integrated checks (20 December; historical evidence, not a v1.5.0 rerun):** Node 24.24.0 / npm 11.21.3 on Linux; all 1,305 unit/component tests in 116 files passed, as did lint, TypeScript, production build, budgets (99.65 KiB initial JS gzip, 11.96 KiB CSS, 91.97 KiB fonts), QA mappings and fonts. Chromium and Firefox desktop and 320px core F1–F6 tests passed in both themes (Firefox 16/16 core-gate cases). The local real MiniLM test passed all six intent examples. Animated theme switching in the substitute Chromium executable crashed at both widths; the same persistence tests passed in Firefox and in reduced-motion Chromium. The complete default Chromium run scheduled 902 cases: 890 passed, 7 failed and 5 conditionally skipped; five of the failed cases passed in targeted correction runs. The two normal-motion selected-profile theme cases remain unresolved in substitute Chromium, so this is not a clean regression run. The full cross-browser matrix, WebKit (missing host libraries) and deployed inference remain distinct release gates. npm audit reported zero advisories. A bounded credential-pattern sweep across 3,571 reachable Git blobs found no confirmed secret; one candidate was a documented public telemetry ingestion key in a dev-only skill. This is not an exhaustive security certification.

**v1.5.0 verification (20 December, [PR #31](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/31)):** Lint, TypeScript, 1,306 Vitest tests, production build, asset budgets (99.96 / 100 KiB initial JavaScript gzip) and QA IDs passed. The Chromium regression run reached 825 of 902 cases before the time limit; this is not a pass count. Help, first-open axe (light), profile-offline and profile-switch theme failures were also observed on main in the test environment. Dashboard contrast during fade-in, 1px cue alignment and FT-16 mini-timer overlap with Lumi were fixed afterward but not rerun. A fresh full browser run, cross-browser verification and deployed inference remain outstanding. Earlier results above do not certify this revision.


**v1.5.2 verification (20 December, [PR #34](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/34)):** On Node 24.18.0, `npm ci` and `npm run check` passed: 1,306 unit/component tests, lint, TypeScript, build, asset budgets, QA IDs and fonts (initial JavaScript 100.00 / 100 KiB gzip, passing the exact-byte budget check). The final targeted Chromium suite passed all 20 launcher, scrollbar, mini-timer and backup-accessibility cases; the desktop sticky-navigation regression passed separately. The final cross-engine suite passed 15 cases in Chromium, Firefox and WebKit (12 scrollbar cases at 320 and 1280px, three desktop sticky-timer cases; three intentional mobile skips). Headless Firefox overrides scrollbar widths, so author width rules are checked together with actual scrolling and computed colour. Before the sticky mini-timer correction, the time-bounded default suite passed 264 of 910, failed 2 selected-profile backup accessibility checks, skipped 5 and left 639 unrun; both failures passed on the corrected branch. The bounded separate cross-browser suite passed 93 of 1,296 and left 1,203 unrun. Full regression suites, physical-device review and deployed inference remain outstanding; this source update was not deployed.

**v1.5.3 candidate (21 December).** On Node 24.18.0, all 1,307 unit and component tests passed along with lint, TypeScript, build, budget, QA mapping and font checks. Initial JavaScript measured 99.81 KiB gzip against a 100 KiB limit. The nine keyboard and mobile scenarios passed 54/54 checks in Chromium, Firefox and WebKit across the two configured widths. To repeat them, run `npx playwright test -c playwright.qa.config.ts keyboard-mobile --workers=2 --timeout=60000`. Full browser coverage, physical devices, assistive technology and live verification remain open.

## Tools and credits

AI tools, app builders, libraries and other tools are disclosed here for judges, including tools from earlier development stages. TALLY is source code, not an app-builder export.

| Category | Tools and actual use |
| --- | --- |
| AI assistance | OpenAI ChatGPT (Codex for v1.5.3 implementation and testing, Dot, GPT workers/subagents, Codex GPT-6.3 Astra and GPT-6.2 Sol, GPT-6 Luna and Terra), T3 Code, Claude Code (v1.5.0 theme, Dashboard and floating Lumi implementation), Claude Sonnet 5.5, Claude Opus 5.5, Gemini 4 Hydrogen via Antigravity — planning, implementation, debugging, reviews, testing and documentation. |
| Engineering guidance | Codebase Memory MCP (0.13.0), Ponytail (5.3.3), DevForge (including UIForge’s mobile-native guidance for v1.5.3), UIForge, AutoForge, QualityForge (partial reviews and documentation/verification guidance); Affan Portfolio V3 scroll reference and student-supplied references. Bundled skills are not all claimed as executed. |
| Source and development | Git, GitHub, GitHub CLI, GitHub connector, Composio, PowerShell, Bash, Node.js, npm, Python, web research. |
| Browser application | HTML, CSS, SVG, JavaScript, TypeScript, React, React DOM, Scheduler, localStorage, IndexedDB, Web Audio and Fullscreen APIs. |
| Optional Lumi | Visi / visi-react 0.2.0 (MIT avatar library), Python, NumPy 2.5.5, ONNX Runtime 1.32.0, Hugging Face Tokenizers 0.21.4 and the pinned Xenova/all-MiniLM-L6-v2 quantized model (Apache-2.0). Cloudflare Workers AI/GPT-OSS-20B and Hack Club AI were earlier investigated/implemented candidates retired from the final runtime. |
| Build and checks | Vite, @vitejs/plugin-react, ESLint, @eslint/js, typescript-eslint, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals, TypeScript type definitions, npm lockfile, Vitest, jsdom, Testing Library (React, jest-dom, user-event), Playwright, axe-core, Chromium, Firefox, WebKit, external @sparticuz/chromium, Chrome DevTools, Lighthouse. |
| Fonts and graphics | Google Fonts, Fontsource Variable DM Sans and Newsreader, fontTools, Brotli, opentype.js, wawoff2, ImageMagick. |
| Data and hosting | LibreOffice Calc (CSV import verification), Vercel (hosting and optional Python function), Hugging Face (pinned public model assets). |
| Readiness work | ChatGPT/Codex, GitHub connector, shell, Python and python-docx for brief extraction, dependency inventory and bounded credential-pattern review, curl for public HTTP check, Playwright, npm. |
| Demo production | ChatGPT/Codex, DemoForge, FFmpeg and ElevenLabs were used to prepare prior demo candidates; final recording/upload is a separate submission item. |

**Licences and attribution:** React, React DOM and Scheduler MIT notices are in [THIRD-PARTY-NOTICES](public/THIRD-PARTY-NOTICES.txt). Visi by joshkim456 is credited under the [MIT licence](public/licenses/visi-react.txt). DM Sans (Copyright 2014 The DM Sans Project Authors) and Newsreader are distributed under SIL Open Font License 1.1: [DM Sans](public/fonts/OFL.txt) and [Newsreader](public/fonts/newsreader-license.txt). The local DM Sans variant adds tabular digit alternatives from Fontsource Variable 5.3.1. MiniLM model and tokenizer: [Xenova/all-MiniLM-L6-v2, pinned revision](https://huggingface.co/Xenova/all-MiniLM-L6-v2/tree/751bff37182d3f1213fa05d7196b954e230abad9). All app calculations are independent of generative AI.

<details>
<summary>Complete npm dependency inventory (direct, transitive and optional; from package-lock.json)</summary>

| Package | Version | Licence metadata | Scope | Optional |
| --- | --- | --- | --- | --- |
| @adobe/css-tools | 4.5.0 | MIT | transitive | False |
| @asamuzakjp/css-color | 3.2.0 | MIT | transitive | False |
| lru-cache | 10.4.3 | ISC | transitive | False |
| @axe-core/playwright | 4.14.1 | MPL-2.0 | direct dev | False |
| @babel/code-frame | 7.29.20 | MIT | transitive | False |
| @babel/compat-data | 7.29.17 | MIT | transitive | False |
| @babel/core | 7.29.20 | MIT | transitive | False |
| @babel/generator | 7.29.20 | MIT | transitive | False |
| @babel/helper-compilation-targets | 7.29.17 | MIT | transitive | False |
| @babel/helper-globals | 7.29.17 | MIT | transitive | False |
| @babel/helper-module-imports | 7.29.17 | MIT | transitive | False |
| @babel/helper-module-transforms | 7.29.20 | MIT | transitive | False |
| @babel/helper-string-parser | 7.29.20 | MIT | transitive | False |
| @babel/helper-validator-identifier | 7.29.20 | MIT | transitive | False |
| @babel/helper-validator-option | 7.29.17 | MIT | transitive | False |
| @babel/helpers | 7.29.20 | MIT | transitive | False |
| @babel/parser | 7.29.20 | MIT | transitive | False |
| @babel/runtime | 7.29.20 | MIT | transitive | False |
| @babel/template | 7.29.17 | MIT | transitive | False |
| @babel/traverse | 7.29.20 | MIT | transitive | False |
| @babel/types | 7.29.20 | MIT | transitive | False |
| @cacheable/memory | 2.2.0 | MIT | transitive | False |
| @cacheable/utils | 2.5.0 | MIT | transitive | False |
| @csstools/color-helpers | 5.1.0 | MIT-0 | transitive | False |
| @csstools/css-calc | 2.1.4 | MIT | transitive | False |
| @csstools/css-color-parser | 3.1.0 | MIT | transitive | False |
| @csstools/css-parser-algorithms | 3.0.5 | MIT | transitive | False |
| @csstools/css-tokenizer | 3.0.4 | MIT | transitive | False |
| @eslint-community/eslint-utils | 4.10.1 | MIT | transitive | False |
| eslint-visitor-keys | 3.4.3 | Apache-2.0 | transitive | False |
| @eslint-community/regexpp | 4.12.4 | MIT | transitive | False |
| @eslint/config-array | 0.23.7 | Apache-2.0 | transitive | False |
| @eslint/config-helpers | 0.7.0 | Apache-2.0 | transitive | False |
| @eslint/core | 1.2.1 | Apache-2.0 | transitive | False |
| @eslint/js | 10.0.1 | MIT | direct dev | False |
| @eslint/object-schema | 3.0.5 | Apache-2.0 | transitive | False |
| @eslint/plugin-kit | 0.7.3 | Apache-2.0 | transitive | False |
| @fontsource-variable/dm-sans | 5.3.1 | OFL-1.1 | direct dev | False |
| @fontsource-variable/newsreader | 5.3.1 | OFL-1.1 | direct runtime | False |
| @humanfs/core | 0.19.2 | Apache-2.0 | transitive | False |
| @humanfs/node | 0.16.8 | Apache-2.0 | transitive | False |
| @humanfs/types | 0.15.0 | Apache-2.0 | transitive | False |
| @humanwhocodes/module-importer | 1.0.1 | Apache-2.0 | transitive | False |
| @humanwhocodes/retry | 0.4.3 | Apache-2.0 | transitive | False |
| @isaacs/nonrecursive-glob-match | 1.1.0 | BlueOak-1.0.0 | transitive | False |
| @jridgewell/gen-mapping | 0.3.13 | MIT | transitive | False |
| @jridgewell/remapping | 2.3.5 | MIT | transitive | False |
| @jridgewell/resolve-uri | 3.1.3 | MIT | transitive | False |
| @jridgewell/sourcemap-codec | 1.6.0 | MIT | transitive | False |
| @jridgewell/trace-mapping | 0.3.31 | MIT | transitive | False |
| @keyv/bigmap | 1.3.1 | MIT | transitive | False |
| @keyv/serialize | 1.1.1 | MIT | transitive | False |
| @oxc-project/types | 0.163.0 | MIT | transitive | False |
| @playwright/test | 1.66.0 | Apache-2.0 | direct dev | False |
| @rolldown/binding-android-arm-eabi | 1.5.1 | MIT | transitive | True |
| @rolldown/binding-android-arm64 | 1.5.1 | MIT | transitive | True |
| @rolldown/binding-darwin-arm64 | 1.5.1 | MIT | transitive | True |
| @rolldown/binding-darwin-x64 | 1.5.1 | MIT | transitive | True |
| @rolldown/binding-freebsd-x64 | 1.5.1 | MIT | transitive | True |
| @rolldown/binding-linux-arm-gnueabihf | 1.5.1 | MIT | transitive | True |
| @rolldown/binding-linux-arm64-gnu | 1.5.1 | MIT | transitive | True |
| @rolldown/binding-linux-arm64-musl | 1.5.1 | MIT | transitive | True |
| @rolldown/binding-linux-ppc64-gnu | 1.5.1 | MIT | transitive | True |
| @rolldown/binding-linux-s390x-gnu | 1.5.1 | MIT | transitive | True |
| @rolldown/binding-linux-x64-gnu | 1.5.1 | MIT | transitive | True |
| @rolldown/binding-linux-x64-musl | 1.5.1 | MIT | transitive | True |
| @rolldown/binding-openharmony-arm64 | 1.5.1 | MIT | transitive | True |
| @rolldown/binding-wasm32-wasi | 1.5.1 | MIT | transitive | True |
| @rolldown/binding-win32-arm64-msvc | 1.5.1 | MIT | transitive | True |
| @rolldown/binding-win32-x64-msvc | 1.5.1 | MIT | transitive | True |
| @rolldown/pluginutils | 1.1.2 | MIT | transitive | False |
| @testing-library/dom | 10.4.2 | MIT | transitive | False |
| @testing-library/jest-dom | 8.0.0 | MIT | direct dev | False |
| dom-accessibility-api | 0.6.3 | MIT | transitive | False |
| @testing-library/react | 16.3.3 | MIT | direct dev | False |
| @testing-library/user-event | 14.6.15 | MIT | direct dev | False |
| @types/aria-query | 5.0.4 | MIT | transitive | False |
| @types/chai | 5.2.3 | MIT | transitive | False |
| @types/deep-eql | 4.0.2 | MIT | transitive | False |
| @types/estree | 1.0.11 | MIT | transitive | False |
| @types/json-schema | 7.0.15 | MIT | transitive | False |
| @types/node | 22.20.8 | MIT | direct dev | False |
| @types/react | 19.3.4 | MIT | direct dev | False |
| @types/react-dom | 19.3.0 | MIT | direct dev | False |
| @typescript-eslint/eslint-plugin | 8.76.0 | MIT | transitive | False |
| ignore | 7.0.18 | MIT | transitive | False |
| @typescript-eslint/parser | 8.76.0 | MIT | transitive | False |
| @typescript-eslint/project-service | 8.76.0 | MIT | transitive | False |
| @typescript-eslint/scope-manager | 8.76.0 | MIT | transitive | False |
| @typescript-eslint/tsconfig-utils | 8.76.0 | MIT | transitive | False |
| @typescript-eslint/type-utils | 8.76.0 | MIT | transitive | False |
| @typescript-eslint/types | 8.76.0 | MIT | transitive | False |
| @typescript-eslint/typescript-estree | 8.76.0 | MIT | transitive | False |
| semver | 7.8.6 | ISC | transitive | False |
| @typescript-eslint/utils | 8.76.0 | MIT | transitive | False |
| @typescript-eslint/visitor-keys | 8.76.0 | MIT | transitive | False |
| @vitejs/plugin-react | 6.3.1 | MIT | direct dev | False |
| @vitest/mocker | 5.1.2 | MIT | transitive | False |
| @vitest/spy | 5.1.2 | MIT | transitive | False |
| acorn | 8.19.2 | MIT | transitive | False |
| acorn-jsx | 5.3.2 | MIT | transitive | False |
| agent-base | 7.1.4 | MIT | transitive | False |
| ajv | 6.15.0 | MIT | transitive | False |
| ansi-regex | 5.0.1 | MIT | transitive | False |
| ansi-styles | 5.2.0 | MIT | transitive | False |
| argparse | 2.0.1 | Python-2.0 | transitive | False |
| aria-query | 5.3.0 | Apache-2.0 | transitive | False |
| assertion-error | 2.0.1 | MIT | transitive | False |
| axe-core | 4.14.1 | MPL-2.0 | transitive | False |
| balanced-match | 4.0.4 | MIT | transitive | False |
| baseline-browser-mapping | 2.11.44 | Apache-2.0 | transitive | False |
| brace-expansion | 5.1.5 | MIT | transitive | False |
| browserslist | 4.29.6 | MIT | transitive | False |
| cacheable | 2.5.0 | MIT | transitive | False |
| caniuse-lite | 1.0.30001834 | CC-BY-4.0 | transitive | False |
| chai | 6.3.0 | MIT | transitive | False |
| convert-source-map | 2.0.0 | MIT | transitive | False |
| cross-spawn | 7.1.2 | MIT | transitive | False |
| css.escape | 1.5.1 | MIT | transitive | False |
| cssstyle | 4.6.0 | MIT | transitive | False |
| csstype | 3.2.4 | MIT | transitive | False |
| data-urls | 5.0.0 | MIT | transitive | False |
| debug | 4.4.3 | MIT | transitive | False |
| decimal.js | 10.6.0 | MIT | transitive | False |
| deep-is | 0.1.4 | MIT | transitive | False |
| dequal | 2.0.3 | MIT | transitive | False |
| detect-libc | 2.1.2 | Apache-2.0 | transitive | False |
| dom-accessibility-api | 0.5.16 | MIT | transitive | False |
| electron-to-chromium | 1.5.511 | ISC | transitive | False |
| entities | 6.0.1 | BSD-2-Clause | transitive | False |
| es-module-lexer | 2.3.2 | MIT | transitive | False |
| escalade | 3.2.0 | MIT | transitive | False |
| escape-string-regexp | 4.0.0 | MIT | transitive | False |
| eslint | 10.17.0 | MIT | direct dev | False |
| eslint-plugin-react-hooks | 7.1.1 | MIT | direct dev | False |
| eslint-plugin-react-refresh | 0.5.8 | MIT | direct dev | False |
| eslint-scope | 9.1.3 | BSD-2-Clause | transitive | False |
| eslint-visitor-keys | 5.0.1 | Apache-2.0 | transitive | False |
| espree | 11.2.0 | BSD-2-Clause | transitive | False |
| esquery | 1.7.0 | BSD-3-Clause | transitive | False |
| estraverse | 5.3.0 | BSD-2-Clause | transitive | False |
| estree-walker | 3.0.3 | MIT | transitive | False |
| esutils | 2.0.3 | BSD-2-Clause | transitive | False |
| expect-type | 1.4.0 | Apache-2.0 | transitive | False |
| fast-deep-equal | 3.1.3 | MIT | transitive | False |
| fast-json-stable-stringify | 2.1.0 | MIT | transitive | False |
| fast-levenshtein | 2.0.6 | MIT | transitive | False |
| fdir | 6.5.0 | MIT | transitive | False |
| file-entry-cache | 11.1.5 | MIT | transitive | False |
| find-up | 5.0.0 | MIT | transitive | False |
| flat-cache | 6.1.23 | MIT | transitive | False |
| flatted | 3.6.1 | ISC | transitive | False |
| fsevents | 2.3.3 | MIT | transitive | True |
| gensync | 1.0.0-beta.2 | MIT | transitive | False |
| glob-parent | 6.0.2 | ISC | transitive | False |
| globals | 17.15.0 | MIT | direct dev | False |
| hashery | 1.5.1 | MIT | transitive | False |
| hermes-estree | 0.25.1 | MIT | transitive | False |
| hermes-parser | 0.25.1 | MIT | transitive | False |
| hookified | 1.15.1 | MIT | transitive | False |
| html-encoding-sniffer | 4.0.0 | MIT | transitive | False |
| http-proxy-agent | 7.0.2 | MIT | transitive | False |
| https-proxy-agent | 7.0.6 | MIT | transitive | False |
| iconv-lite | 0.6.3 | MIT | transitive | False |
| ignore | 5.3.2 | MIT | transitive | False |
| imurmurhash | 0.1.4 | MIT | transitive | False |
| indent-string | 4.0.0 | MIT | transitive | False |
| is-extglob | 2.1.1 | MIT | transitive | False |
| is-glob | 4.0.3 | MIT | transitive | False |
| is-potential-custom-element-name | 1.0.1 | MIT | transitive | False |
| isexe | 2.0.0 | ISC | transitive | False |
| js-tokens | 4.0.0 | MIT | transitive | False |
| jsdom | 26.1.0 | MIT | direct dev | False |
| jsesc | 3.1.0 | MIT | transitive | False |
| json-schema-traverse | 0.4.1 | MIT | transitive | False |
| json-stable-stringify-without-jsonify | 1.0.1 | MIT | transitive | False |
| json5 | 2.2.3 | MIT | transitive | False |
| keyv | 5.6.0 | MIT | transitive | False |
| levn | 0.4.1 | MIT | transitive | False |
| lightningcss | 1.33.0 | MPL-2.0 | transitive | False |
| lightningcss-android-arm64 | 1.33.0 | MPL-2.0 | transitive | True |
| lightningcss-darwin-arm64 | 1.33.0 | MPL-2.0 | transitive | True |
| lightningcss-darwin-x64 | 1.33.0 | MPL-2.0 | transitive | True |
| lightningcss-freebsd-x64 | 1.33.0 | MPL-2.0 | transitive | True |
| lightningcss-linux-arm-gnueabihf | 1.33.0 | MPL-2.0 | transitive | True |
| lightningcss-linux-arm64-gnu | 1.33.0 | MPL-2.0 | transitive | True |
| lightningcss-linux-arm64-musl | 1.33.0 | MPL-2.0 | transitive | True |
| lightningcss-linux-x64-gnu | 1.33.0 | MPL-2.0 | transitive | True |
| lightningcss-linux-x64-musl | 1.33.0 | MPL-2.0 | transitive | True |
| lightningcss-win32-arm64-msvc | 1.33.0 | MPL-2.0 | transitive | True |
| lightningcss-win32-x64-msvc | 1.33.0 | MPL-2.0 | transitive | True |
| locate-path | 6.0.0 | MIT | transitive | False |
| lru-cache | 5.1.1 | ISC | transitive | False |
| lz-string | 1.5.0 | MIT | transitive | False |
| magic-string | 1.5.1 | MIT | transitive | False |
| min-indent | 1.0.1 | MIT | transitive | False |
| minimatch | 11.0.13 | BlueOak-1.0.0 | transitive | False |
| ms | 2.1.3 | MIT | transitive | False |
| nanoid | 3.3.20 | MIT | transitive | False |
| napi-windows-process-start-time | 0.1.0 | MIT | transitive | True |
| natural-compare | 1.4.0 | MIT | transitive | False |
| node-releases | 2.0.69 | MIT | transitive | False |
| nwsapi | 2.2.28 | MIT | transitive | False |
| obug | 3.0.0 | MIT | transitive | False |
| opentype.js | 2.0.2 | MIT | direct dev | False |
| optionator | 0.9.4 | MIT | transitive | False |
| p-limit | 3.1.0 | MIT | transitive | False |
| p-locate | 5.0.0 | MIT | transitive | False |
| parse5 | 7.3.0 | MIT | transitive | False |
| path-exists | 4.0.0 | MIT | transitive | False |
| path-key | 3.1.1 | MIT | transitive | False |
| picocolors | 1.1.1 | ISC | transitive | False |
| picomatch | 4.0.7 | MIT | transitive | False |
| playwright | 1.66.0 | Apache-2.0 | transitive | False |
| playwright-core | 1.66.0 | Apache-2.0 | transitive | False |
| postcss | 8.5.35 | MIT | transitive | False |
| prelude-ls | 1.2.1 | MIT | transitive | False |
| pretty-format | 27.5.1 | MIT | transitive | False |
| punycode | 2.3.1 | MIT | transitive | False |
| qified | 0.10.1 | MIT | transitive | False |
| hookified | 2.2.0 | MIT | transitive | False |
| react | 19.3.1 | MIT | direct runtime | False |
| react-dom | 19.3.1 | MIT | direct runtime | False |
| react-is | 17.0.2 | MIT | transitive | False |
| redent | 3.0.0 | MIT | transitive | False |
| rolldown | 1.5.1 | MIT | transitive | False |
| rrweb-cssom | 0.8.0 | MIT | transitive | False |
| safer-buffer | 2.1.2 | MIT | transitive | False |
| saxes | 6.0.0 | ISC | transitive | False |
| scheduler | 0.28.0 | MIT | transitive | False |
| semver | 6.3.2 | ISC | transitive | False |
| shebang-command | 2.0.0 | MIT | transitive | False |
| shebang-regex | 3.0.0 | MIT | transitive | False |
| source-map-js | 1.3.0 | BSD-3-Clause | transitive | False |
| std-env | 4.3.0 | MIT | transitive | False |
| strip-indent | 3.0.0 | MIT | transitive | False |
| symbol-tree | 3.2.4 | MIT | transitive | False |
| tinybench | 6.2.5 | MIT | transitive | False |
| tinyexec | 1.5.1 | MIT | transitive | False |
| tinyglobby | 0.2.17 | MIT | transitive | False |
| tldts | 6.1.86 | MIT | transitive | False |
| tldts-core | 6.1.86 | MIT | transitive | False |
| tough-cookie | 5.1.2 | BSD-3-Clause | transitive | False |
| tr46 | 5.1.1 | MIT | transitive | False |
| ts-api-utils | 2.5.0 | MIT | transitive | False |
| type-check | 0.4.0 | MIT | transitive | False |
| typescript | 5.9.3 | Apache-2.0 | direct dev | False |
| typescript-eslint | 8.76.0 | MIT | direct dev | False |
| undici-types | 6.21.0 | MIT | transitive | False |
| update-browserslist-db | 1.4.0 | MIT | transitive | False |
| uri-js | 4.4.1 | BSD-2-Clause | transitive | False |
| visi-react | 0.2.0 | MIT | direct runtime | False |
| vite | 8.4.4 | MIT | direct dev | False |
| vitest | 5.1.2 | MIT | direct dev | False |
| w3c-xmlserializer | 5.0.0 | MIT | transitive | False |
| wawoff2 | 2.0.1 | MIT | direct dev | False |
| webidl-conversions | 7.0.0 | BSD-2-Clause | transitive | False |
| whatwg-encoding | 3.1.1 | MIT | transitive | False |
| whatwg-mimetype | 4.0.0 | MIT | transitive | False |
| whatwg-url | 14.2.0 | MIT | transitive | False |
| which | 2.0.2 | ISC | transitive | False |
| why-is-node-running | 3.2.1 | MIT | transitive | False |
| word-wrap | 1.2.5 | MIT | transitive | False |
| ws | 8.23.3 | MIT | transitive | False |
| xml-name-validator | 5.0.0 | Apache-2.0 | transitive | False |
| xmlchars | 2.2.0 | MIT | transitive | False |
| yallist | 3.1.1 | ISC | transitive | False |
| yocto-queue | 0.1.0 | MIT | transitive | False |
| zod | 4.6.7 | MIT | transitive | False |
| zod-validation-error | 4.0.2 | MIT | transitive | False |

</details>

The optional Python function additionally pins NumPy, ONNX Runtime and Tokenizers in requirements.txt. Python transitive packages observed in the local readiness environment: certifi 2026.11.20, charset-normalizer 3.5.3, filelock 4.7.0, flatbuffers 26.12.11, fsspec 2026.9.0, hf-xet 1.8.2, huggingface_hub 0.36.2, idna 3.22, packaging 26.4, protobuf 7.37.1, PyYAML 6.0.5, requests 2.34.2, tqdm 4.70.2, typing_extensions 4.16.0, urllib3 2.8.1. Deployment resolves its own transitive versions. Development-only bundled skill collections are separate from application dependencies.

## Submission and version status

The repository is public (GitHub metadata verified on 20 December), and the unauthenticated live URL returned HTTP 200 on that date. A fresh Firefox attempt stopped at a certificate-trust error in the test environment; no bypass was used. This does not certify the deployed revision, private-window interactivity or future uptime. This source is the unreleased v1.5.5 History and offline fixes candidate, built on the v1.5.4 technical SEO and production-indexability review stack and v1.5.3 keyboard and mobile candidate. The historical v1.5.3 base is v1.5.2 ([PR #34](https://github.com/Affan0786isOP/TALLY-See-where-your-time-goes/pull/34)): the Visi avatar launcher, hidden Lumi scrollbar and themed site scrollbars. It builds on the v1.5.1 weekly shortfall alert, v1.5.0 paper-and-red-pencil theme, v1.4.1 competition readiness and integrated v1.4.0. This source version is not a claim that the live site has been redeployed. Earlier video candidates are historical and do not represent the final integrated app. The final explanation video must be 2–3 minutes, show all six mandatory features, explain one implementation challenge and describe a next improvement. The official brief requires an accessible Drive or unlisted YouTube link, a public GitHub repository and a login-free live app kept available through 27 December 2026. The submission deadline stated in the brief was 19 December 2026 at 11:59 PM IST; organizer acceptance of any later changes is not guaranteed.

Optional project records: [Changelog](CHANGELOG.md), [version history](HISTORY.md), [contributing](CONTRIBUTING.md), [detailed technical verification](docs/planning/ROADMAP-VERIFY.md). Everything required for a judge's product walkthrough, screenshots and tool disclosures is above.
