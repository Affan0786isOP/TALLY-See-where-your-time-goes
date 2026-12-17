# Stage 02 — Foundation

Affan said “start” on 17 Dec. Preflight at 12:21 IST. Target 14:21, then 17:21, 19:21, 21:21 and 23:21 IST. Preserve verification time and fixed deadlines.
Branch stage/02-foundation from 8228bdbe293839d7bc715c5a2a25dec19b382261. Read the Stage 2 row in docs/README.md, 6A, 6B and applicable 7B layers. Tests first. Use Ponytail 5.3.3 at ~/.claude/plugins/cache/ponytail/ponytail/5.3.3/AGENTS.md. Record local versions, browser availability and checks.

| Owner | Assigned paths |
| --- | --- |
| Hydrogen | Root tooling, lockfile, .github, scripts, src/styles/tokens.css, fonts under public/fonts, tests/setup.ts. Node 24.18.0. Playwright tests/e2e, Vitest elsewhere. |
| Sol | src/domain/session.ts and calendar.ts, src/storage/local.ts and colocated tests. ST baseline and recovery. |
| Sonnet | index.html, src/main.tsx, src/app, src/ui, remaining styles, brand assets, shell tests and tests/e2e. NAV, ERR, MOB-07–08, theme and storage integration. |
| Astra | Integration, notes, evidence and PR. Opus independently reviews before merge. |

Sol publishes types first. Sonnet uses those exports and Hydrogen's tokens. Avoid editing others' paths. No stage 3 features. No deployment or publication.

Checkpoint at a45c9c6. Opus independently cleared the code fixes on a clean archive with Node 24.18.0. Clean install, lint, types, 59 Vitest tests, build, gzip budgets, font verification and 229-ID mapping passed. Playwright passed 46 checks across both widths with CI=1 and shut down normally. Full NAV-06 totals and form drafts await later stages.

Affan approved [option A](digit-comparison.html) and directed private development with hosting pending. The supplied StudySprint statement matches the brief. Separate screening guidelines remain unverified. **For review by Claude** — local DM Sans variant, disabled Add until Stage 3, theme failure copy and text resizing without a resize event. No production authorization.
Graph Verify baseline C-Users-affan-OneDrive-Documents-CODING-PROJECTS-UpGrad-Projects at 06:53:12Z, full index. Architecture summary and coverage scopes src, tests, .github checked. git ls-files src tests empty. No existing app call chains to reuse. Look up new symbols via graph when available, fall back to scoped reads for coverage gaps.

Merge BLOCKED. [PR run](https://github.com/Affan0786isOP/Upgrad-Project/actions/runs/50027015784) and [push run](https://github.com/Affan0786isOP/Upgrad-Project/actions/runs/50027006951) at a45c9c6 reported zero steps on both Node versions. Actions enabled, cause unverified. Obtain runner diagnostics and green CI before merge. Sol's font task stopped on a workspace credit error. Astra completed the font script and browser checks. Opus reproduced equivalent typography with a different binary hash.

For Stage 9, test the backup-only startup path through a successful theme save and reload. Preserve the backup. A real two-tab race remains untested.
