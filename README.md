# Tally · StudySprint

IAIB 2026 browser-only study planner. **Stage 3 session entry is underway.** The [foundation](docs/stage-notes/stage-02.md) passed independent local review and awaits green CI. See the [entry brief](docs/stage-notes/stage-03.md) for current work. No release has shipped.

[Agent instructions](AGENTS.md) · [Start by stage](docs/README.md) · [Competition brief](docs/COMPETITION-BRIEF.md) · [Full index](docs/planning/MASTER-ROADMAP.md)

## Assets and tools

Tally uses React, React DOM, TypeScript, Vite, CSS and SVG. Development and review used T3 Code, Codex (Astra and Sol), Claude (Sonnet and Opus), Gemini Hydrogen, Ponytail and codebase-memory-mcp. Tests use Vitest, Testing Library, jsdom, Playwright and axe. See the [tool ledger](docs/submission/tool-disclosures.md) for details and evidence.

DM Sans — Copyright 2014 The DM Sans Project Authors. The local Tally DM Sans variant is distributed under the [SIL Open Font License 1.1](public/fonts/OFL.txt). It adds a tabular alternative for each digit, reusing the original shapes. The source is the Latin variable WOFF2 from @fontsource-variable/dm-sans 5.3.1 (v17).

The [checked-in WOFF2](public/fonts/dm-sans-latin-wght-normal.woff2) has SHA-256 `0408a77ceaec1866e66d2798938959fa161a840566c110e23fb0450c2deedd70`. Rebuilding can produce a different hash even when the glyphs, spacing and OpenType features match.

To regenerate the font after `npm ci`, use Python with fontTools 4.62.1 and Brotli 1.2.0. Run `python scripts/build-tabular-font.py` to verify the source hash and generate the variant. Run `npm run check:fonts` to check glyph coverage and digit widths, then `npm run build` and `npm run test:e2e -- typography.spec.ts` to verify alignment in the browser.
