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

Checkpoint at cce7ac7. Storage 9c6fe49 and shell cce7ac7 integrated locally with working-tree tooling. Node 24.18.0, npm 11.16.0, Playwright Chromium, Chrome and Edge present. GitHub Actions list readable, initially empty. Logs and artifacts unverified.

Local lint, types, 56 Vitest tests, build, gzip budgets and 229-ID mapping passed. First browser command stalled at teardown. Isolated Vite preview on 4218 with two workers passed 42 checks. Full NAV-06 totals and form drafts await later stages. CI and Opus NOT_RUN.

DM Sans lacks tnum. See [comparison](digit-comparison.html). Await Affan on typography, competition rules and hosting. **For review by Claude** — disabled Add until Stage 3, theme failure copy, text resizing without a resize event. No production authorization.
Graph Verify baseline C-Users-affan-OneDrive-Documents-CODING-PROJECTS-UpGrad-Projects at 06:53:12Z, full index. Architecture summary and coverage scopes src, tests, .github checked. git ls-files src tests empty. No existing app call chains to reuse. Look up new symbols via graph when available, fall back to scoped reads for coverage gaps.

Opus review of 4ea1d3a BLOCKED. Neither Actions job started a step. Actions enabled, billing inaccessible. Follow-up fixes cover isolated preview ports, font check order, backup retry safety, pre-paint version handling and conflict notices. On Node 24.18.0 local verification passed 59 unit/component and 44 browser checks, lint, types, build, budgets and QA mapping. Font gate still fails. On Windows the test preview needed manual termination after the checks. Rerun on a clean runner and obtain independent sign-off after blockers clear.
