# Tally tool disclosures

Stage 2 working ledger. README and submission form inclusion are pending for every row except the README font attribution. Nothing has shipped. Reconcile with the lockfile and [8B](../planning/phase-08/8B-submission-plan.md) before release.

| Tool and revision | Category and use | Evidence | Status |
| --- | --- | --- | --- |
| T3 Code, Codex GPT-6.3 Astra and GPT-6.2 Sol | Orchestration, storage and calendar logic, tests | Stage 2 brief, 9c6fe49 | Executed |
| Claude Sonnet 5.5 | Shell and browser tests | cce7ac7 | Executed |
| Gemini 4 Hydrogen | Scaffold, workflow, fonts and tokens | Stage 2 brief and tooling files | Executed |
| codebase-memory-mcp 0.13.0 | Repository index and coverage | 17 Dec local index | Executed |
| Ponytail 5.3.3 | Coding guidance and Sonnet self-check | Stage 2 brief and shell report | Consulted, self-check executed |
| Node 24.18.0, npm 11.16.0, TypeScript 5.9.3, Vite 8.4.4, ESLint 10.17.0 | Local build and static checks | Lockfile and local runs | Executed |
| React and React DOM 19.3.1, CSS, SVG | Browser UI and approved logo | src/app, src/ui and production build | Executed |
| Vitest 5.1.2, Testing Library, jsdom, Playwright 1.66.0, Chromium, axe Playwright 4.14.1 | Component, browser and accessibility checks | Lockfile, src tests and tests/e2e | Executed |
| Fontsource Variable DM Sans 5.3.1, Google Fonts v17, OFL 1.1 | Source for Tally DM Sans | public/fonts, README | Modified and tested locally |
| Python, fontTools 4.62.1, Brotli 1.2.0 | Generate tabular figures and compare outlines | scripts/build-tabular-font.py | Executed |
| Claude Opus 5.5 | Independent Stage 2 review and clean rerun | Handoffs 54 and 56 | Executed on 4ea1d3a and a45c9c6 |
| opentype.js 2.0.2, wawoff2 2.0.1 | Inspect font and digit metrics | scripts/verify-dm-sans.mjs | Executed |
| Git, GitHub and GitHub CLI | Private branch setup and Actions access | 8228bdb and repository metadata | Executed |
| Web research | Organizer information and hosting terms | [IAIB](https://sot.upgrad.com/events/iaib), [Vercel §4](https://vercel.com/legal/terms) | Consulted |

Planning tools and earlier research are recorded in 8B §8.3B. Carry those forward separately from implementation evidence.
