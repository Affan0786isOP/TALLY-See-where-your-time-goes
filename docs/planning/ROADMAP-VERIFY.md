# Verification ledger

## Baseline · 2eddf9d1226b8f2977ae164646bff69058dd2312

Windows, PowerShell, Node 24.18.0 per .nvmrc, npm 11.16.0. Both manifests identify 1.3.0. Fetched origin and inspected remote heads and tags. No prior completion branch. Tracked files clean.

- `npm ci --no-audit --no-fund` installed 243 packages. npm reported a whatwg-encoding deprecation. `npm ls --depth=0` resolved direct dependencies.
- Run `npm run check` and the Playwright gates before attributing results to this revision. Desktop and touch emulation do not establish physical device behavior.

- npm run check passed lint and typecheck. Default Vitest parallelism produced 915 passes and 16 failures including 5-second timeouts. Retest with npm test -- --maxWorkers=3.
- npm run build, check:budgets, check:qa-ids (229 IDs) and check:fonts passed independently. Gzip JS 96.73 KiB, CSS 12.41 KiB, fonts 91.97 KiB.
- npm run test:e2e -- core-gate.spec.ts --workers=2 --reporter=list passed 16/16, no skips. Chromium 1280x720 and 320x640 touch emulation, both themes. Full browser restart tracked separately.
