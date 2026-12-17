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

Checkpoint at 8228bdb. All checks NOT_RUN. Production proof requires separate clearance.
Graph Verify baseline C-Users-affan-OneDrive-Documents-CODING-PROJECTS-UpGrad-Projects at 06:53:12Z, full index. Architecture summary and coverage scopes src, tests, .github checked. git ls-files src tests empty. No existing app call chains to reuse. Look up new symbols via graph when available, fall back to scoped reads for coverage gaps.
