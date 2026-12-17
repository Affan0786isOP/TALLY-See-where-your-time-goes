# Tally · StudySprint

IAIB 2026 browser-only study planner. **Stage 2 is underway.** See the [foundation brief](docs/stage-notes/stage-02.md) for scope and verification status. No release has shipped.

[Agent instructions](AGENTS.md) · [Start by stage](docs/README.md) · [Competition brief](docs/COMPETITION-BRIEF.md) · [Full index](docs/planning/MASTER-ROADMAP.md)

## Assets and tools

Tally uses React, React DOM, TypeScript, Vite, CSS and SVG. Development and review used T3 Code, Codex (Astra and Sol), Claude (Sonnet and Opus), Gemini Hydrogen, Ponytail and codebase-memory-mcp. Tests use Vitest, Testing Library, jsdom, Playwright and axe. See the [tool ledger](docs/submission/tool-disclosures.md) for details and evidence.

DM Sans — Copyright 2014 The DM Sans Project Authors. The local Tally DM Sans variant is distributed under the [SIL Open Font License 1.1](public/fonts/OFL.txt). It adds a tabular alternative for each digit, reusing the original shapes. The source is the Latin variable WOFF2 from @fontsource-variable/dm-sans 5.3.1 (v17).

The modified font is included in the repository. To regenerate it after `npm ci`, use Python with fontTools 4.62.1 and Brotli 1.2.0, run `python scripts/build-tabular-font.py` and then `npm run check:fonts`. The script checks the source SHA-256. The resulting file has SHA-256 `0408a77ceaec1866e66d2798938959fa161a840566c110e23fb0450c2deedd70`.
